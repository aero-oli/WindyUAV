import type { KpPoint, KpResult } from './types';

const NOAA_KP_FORECAST_URL =
    'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';

interface NoaaKpRecord {
    time_tag?: string;
    kp?: number;
    observed?: 'observed' | 'estimated' | 'predicted';
}

export const fetchKpForecast = async (): Promise<KpResult> => {
    try {
        const response = await fetch(NOAA_KP_FORECAST_URL, { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`NOAA/SWPC returned ${response.status}`);
        }

        const records = (await response.json()) as NoaaKpRecord[];
        const points: KpPoint[] = records
            .map(record => {
                const timestamp = record.time_tag ? Date.parse(`${record.time_tag}Z`) : Number.NaN;
                if (!Number.isFinite(timestamp) || !Number.isFinite(record.kp)) {
                    return null;
                }

                return {
                    timestamp,
                    kp: Number(record.kp),
                    source: record.observed ?? 'predicted',
                };
            })
            .filter((point): point is KpPoint => point !== null);

        const hasPredicted = points.some(point => point.source === 'predicted');
        const hasEstimated = points.some(point => point.source === 'estimated');

        return {
            status: 'available',
            label: hasPredicted
                ? 'NOAA/SWPC forecast Kp'
                : hasEstimated
                  ? 'NOAA/SWPC estimated Kp, not forecast'
                  : 'NOAA/SWPC recent observed Kp, not forecast',
            points,
        };
    } catch (error) {
        return {
            status: 'unavailable',
            label: 'Kp unavailable',
            points: [],
            error: error instanceof Error ? error.message : 'Unknown Kp fetch error',
        };
    }
};
