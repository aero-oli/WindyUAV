import { getPointForecastData } from '@windy/fetch';
import store from '@windy/store';

import { asFiniteNumber, kelvinToCelsius, metersPerSecondToKnots, pascalToHectopascal, roundValue } from './units';

import type { DataHash, LatLon, WeatherDataPayload } from '@windy/interfaces.d';
import type { ForecastPoint, ForecastResult } from './types';

type ForecastHash = DataHash & Record<string, unknown>;
type ForecastModel = Parameters<typeof getPointForecastData>[0];

const pointForecastOptions = {
    detail: 'true',
};

const readNumberAt = (data: ForecastHash, key: string, index: number): number | undefined => {
    const value = data[key];
    if (!Array.isArray(value)) {
        return undefined;
    }

    return asFiniteNumber(value[index]);
};

const readStringAt = (data: ForecastHash, key: string, index: number): string | undefined => {
    const value = data[key];
    if (!Array.isArray(value)) {
        return undefined;
    }

    const item = value[index];
    return typeof item === 'string' ? item : undefined;
};

export const normaliseWindyForecast = (payload: WeatherDataPayload<DataHash>): ForecastResult => {
    const data = payload.data as ForecastHash;
    const steps: ForecastPoint[] = data.ts.map((timestamp, index) => {
        const windMs = readNumberAt(data, 'wind', index);
        const gustMs = readNumberAt(data, 'gust', index);
        const tempK = readNumberAt(data, 'temp', index);
        const pressurePa = readNumberAt(data, 'pressure', index);

        return {
            timestamp,
            windKt: windMs === undefined ? undefined : roundValue(metersPerSecondToKnots(windMs)),
            gustKt: gustMs === undefined ? undefined : roundValue(metersPerSecondToKnots(gustMs)),
            precipMm: readNumberAt(data, 'mm', index),
            convPrecipMm: readNumberAt(data, 'convPrecip', index),
            precipType: readStringAt(data, 'weathercode', index),
            tempC: tempK === undefined ? undefined : roundValue(kelvinToCelsius(tempK)),
            cape: readNumberAt(data, 'cape', index),
            lowCloudCoverPercent: readNumberAt(data, 'lclouds', index),
            midCloudCoverPercent: readNumberAt(data, 'mclouds', index),
            highCloudCoverPercent: readNumberAt(data, 'hclouds', index),
            relativeHumidityPercent: readNumberAt(data, 'rh', index),
            pressureHpa:
                pressurePa === undefined ? undefined : roundValue(pascalToHectopascal(pressurePa), 0),
        };
    });

    const model = payload.header.model;
    const mergedLabel = payload.header.mergedModelName
        ? ` merged with ${payload.header.mergedModelName}`
        : '';

    return {
        model,
        modelLabel: `${model.toUpperCase()}${mergedLabel}`,
        source: `Windy point forecast, ${payload.header.step}h steps`,
        steps,
        rawKeys: Object.keys(data),
    };
};

export const fetchForecast = async (location: LatLon): Promise<ForecastResult> => {
    const product = store.get('product') as ForecastModel;
    const response = await getPointForecastData<DataHash, LatLon & { interpolate: boolean }>(
        product,
        { ...location, interpolate: true },
        pointForecastOptions,
    );

    return normaliseWindyForecast(response.data);
};
