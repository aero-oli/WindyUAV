import { getPointForecastData } from '@windy/fetch';

import { asFiniteNumber, kelvinToCelsius, metersPerSecondToKnots } from './units';

import type { LatLon } from '@windy/interfaces';
import type { ForecastInterval, ForecastPoint, ForecastResult } from './types';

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

const intervalPreferenceKeys = ['detailDefault1h', 'detail1h'] as const;

export const readWindyForecastInterval = (get: (key: (typeof intervalPreferenceKeys)[number]) => unknown): ForecastInterval => {
    for (const key of intervalPreferenceKeys) {
        try {
            const hourly = get(key);
            if (typeof hourly === 'boolean') return hourly ? 1 : 3;
        } catch {
            // Windy throws when its client does not recognise a store key.
        }
    }
    return 3;
};

interface WindyPointForecast {
    data?: Record<string, unknown>;
    header?: { model?: string; step?: number };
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
        const windDir = readNumberAt(data, 'windDir', index);
        const gust = readNumberAt(data, 'windGust', index);
        const temperature = readNumberAt(data, 'temperature', index);
        steps.push({
            timestamp,
            windKt: wind === undefined ? undefined : metersPerSecondToKnots(wind),
            windDirectionDeg: windDir !== undefined && windDir >= 0 && windDir <= 360 ? windDir % 360 : undefined,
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
    const uniqueSteps = steps.filter((step, index) => step.timestamp !== steps[index - 1]?.timestamp);
    const gaps = uniqueSteps.map((step, index) =>
        (step.timestamp - (uniqueSteps[index - 1]?.timestamp ?? step.timestamp)) / 3_600_000,
    );
    const reportedInterval = header?.step === 1 || header?.step === 3 ? header.step : undefined;
    const hasHourlySteps = gaps.includes(1);
    uniqueSteps.forEach((step, index) => {
        const gap = gaps[index];
        // A three-hour jump in an hourly forecast may be a gap, not a longer accumulation.
        if (gap === 1) step.intervalHours = 1;
        else if (reportedInterval) step.intervalHours = reportedInterval;
        else if (gap === 3 && !hasHourlySteps) step.intervalHours = 3;
    });

    return {
        modelLabel: (header?.model || model).toUpperCase(),
        timeZone: readTimeZone(celestial?.TZname),
        steps: uniqueSteps,
    };
};

export const fetchForecast = async (
    location: LatLon, model: ForecastModel, interval: ForecastInterval, useCache = true,
): Promise<ForecastResult> => {
    const response = await getPointForecastData(model, { ...location, interpolate: true, step: interval }, undefined, { cache: useCache });
    return normaliseWindyForecast(response.data, model);
};
