import config from '../pluginConfig';

import type { LatLon } from '@windy/interfaces';

const coordinate = (value: unknown): number => {
    if (typeof value === 'number') return value;
    return typeof value === 'string' && value.trim() ? Number(value) : NaN;
};

export const pointFromRoute = (location?: { lat?: unknown; lon?: unknown }): LatLon | undefined => {
    const lat = coordinate(location?.lat);
    const lon = coordinate(location?.lon);
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : undefined;
};

export const siteLink = ({ lat, lon }: LatLon): string => {
    const wrappedLon = Math.abs(lon) > 180 ? (((lon + 180) % 360 + 360) % 360) - 180 : lon;
    const route = config.routerPath.split('/:')[0];
    return `https://www.windy.com/plugin${route}/${lat}/${wrappedLon}`;
};
