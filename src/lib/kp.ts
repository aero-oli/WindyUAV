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
        const response = await fetch(NOAA_KP_FORECAST_URL, {
            cache: 'no-store',
            signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
            throw new Error(`NOAA/SWPC returned ${response.status}`);
        }

        const records = (await response.json()) as NoaaKpRecord[];
        const points: KpPoint[] = records
            .map(record => {
                const time = record.time_tag ?? '';
                const timestamp = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(time) ? time : `${time}Z`);
                if (!Number.isFinite(timestamp) || record.kp === undefined || !Number.isFinite(record.kp) || record.kp < 0 || record.kp > 9) {
                    return null;
                }

                return {
                    timestamp,
                    kp: record.kp,
                    source: record.observed ?? 'predicted',
                };
            })
            .filter((point): point is KpPoint => point !== null);

        if (points.length === 0) {
            throw new Error('NOAA/SWPC returned no usable Kp values');
        }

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
