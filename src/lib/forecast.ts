import { getPointForecastData } from '@windy/fetch';

import { asFiniteNumber, kelvinToCelsius, metersPerSecondToKnots } from './units';

import type { LatLon } from '@windy/interfaces';
import type { ForecastPoint, ForecastResult } from './types';

export type ForecastModel = Parameters<typeof getPointForecastData>[0];

// Windy’s map product can also be an observation or a non-weather layer.
const weatherModels: readonly ForecastModel[] = [
    'ecmwf', 'gfs', 'icon', 'mblue', 'ukv', 'iconEu', 'iconD2', 'czeAladin',
    'arome', 'aromeAntilles', 'aromeFrance', 'aromeReunion',
    'namConus', 'namHawaii', 'namAlaska', 'canHrdps', 'hrrrAlaska', 'hrrrConus',
    'bomAccess', 'bomAccessAd', 'bomAccessBn', 'bomAccessDn', 'bomAccessPh', 'bomAccessSy', 'bomAccessVt', 'jmaMsm',
];

export const selectForecastModel = (product: unknown, fallback: ForecastModel = 'ecmwf'): ForecastModel =>
    weatherModels.find(model => model === product) ?? fallback;

interface WindyPointForecast {
    data?: Record<string, unknown>;
    header?: { model?: string };
    celestial?: { TZname?: string };
}

const readNumberAt = (data: Record<string, unknown>, key: string, index: number): number | undefined => {
    const values = data[key];
    return Array.isArray(values) ? asFiniteNumber(values[index]) : undefined;
};

const readTimeZone = (value: string | undefined): string => {
    try {
        return new Intl.DateTimeFormat('en', { timeZone: value || 'UTC' }).resolvedOptions().timeZone;
    } catch {
        return 'UTC';
    }
};

export const normaliseWindyForecast = (payload: unknown, model: ForecastModel): ForecastResult => {
    const { data, header, celestial } = (payload ?? {}) as WindyPointForecast;
    if (!data || !Array.isArray(data.ts)) {
        throw new Error('Windy returned no forecast times.');
    }

    const steps: ForecastPoint[] = [];
    data.ts.forEach((value, index) => {
        const timestamp = asFiniteNumber(value);
        if (timestamp === undefined || !Number.isFinite(new Date(timestamp).getTime())) {
            return;
        }

        const wind = readNumberAt(data, 'wind', index);
        const gust = readNumberAt(data, 'windGust', index);
        const temperature = readNumberAt(data, 'temperature', index);
        steps.push({
            timestamp,
            windKt: wind === undefined ? undefined : metersPerSecondToKnots(wind),
            gustKt: gust === undefined ? undefined : metersPerSecondToKnots(gust),
            tempC: temperature === undefined ? undefined : kelvinToCelsius(temperature),
            precipMm: readNumberAt(data, 'precipAmount', index),
            convPrecipMm: readNumberAt(data, 'precipConvectiveAmount', index),
            cape: readNumberAt(data, 'cape', index),
            lowCloudCoverPercent: readNumberAt(data, 'lclouds', index),
        });
    });

    if (!steps.length) {
        throw new Error('Windy returned no forecast times.');
    }

    steps.sort((a, b) => a.timestamp - b.timestamp);
    steps.forEach((step, index) => {
        const previous = steps[index - 1];
        if (previous && step.timestamp > previous.timestamp) {
            step.intervalHours = (step.timestamp - previous.timestamp) / 3_600_000;
        }
    });

    return {
        modelLabel: (header?.model || model).toUpperCase(),
        timeZone: readTimeZone(celestial?.TZname),
        steps,
    };
};

export const fetchForecast = async (location: LatLon, model: ForecastModel, useCache = true): Promise<ForecastResult> => {
    const response = await getPointForecastData(model, { ...location, interpolate: true }, undefined, { cache: useCache });
    return normaliseWindyForecast(response.data, model);
};
