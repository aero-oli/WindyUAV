import { describe, expect, it, vi } from 'vitest';

import { fetchForecast, normaliseWindyForecast, selectForecastModel } from './forecast';
import { getPointForecastData } from '@windy/fetch';

vi.mock('@windy/fetch', () => ({ getPointForecastData: vi.fn() }));

const firstTime = Date.parse('2026-11-28T15:00:00Z');
const secondTime = firstTime + 3 * 3_600_000;
const payload = {
    header: { model: 'ECMWF' },
    celestial: { TZname: 'Europe/London' },
    data: {
        ts: [firstTime, secondTime, null],
        wind: [7.25, 5.1],
        windGust: [null, 11.77],
        temperature: [275.27, 286.75],
        precipAmount: [0, 0.48],
        precipConvectiveAmount: [0, 0.08],
    },
};

describe('Windy point forecast', () => {
    it('keeps the preferred or last forecast model on observation and other non-weather layers', () => {
        expect(selectForecastModel('radar')).toBe('ecmwf');
        expect(selectForecastModel('radar', 'gfs')).toBe('gfs');
        expect(selectForecastModel('satellite', 'ukv')).toBe('ukv');
        expect(selectForecastModel('cams')).toBe('ecmwf');
        expect(selectForecastModel(undefined)).toBe('ecmwf');
    });

    it('follows a supported model when Windy switches back to a weather layer', () => {
        expect(selectForecastModel('ukv', 'ecmwf')).toBe('ukv');
        expect(selectForecastModel('iconEu', 'ukv')).toBe('iconEu');
    });

    it('requests the current forecast without the legacy detail include', async () => {
        const point = { lat: 51.5, lon: -0.125 };
        vi.mocked(getPointForecastData).mockResolvedValue({ data: payload } as never);

        await expect(fetchForecast(point, 'ecmwf')).resolves.toMatchObject({ modelLabel: 'ECMWF' });
        expect(getPointForecastData).toHaveBeenCalledWith('ecmwf', { ...point, interpolate: true }, undefined, { cache: true });
    });

    it('bypasses Windy’s forecast cache on a manual retry', async () => {
        const point = { lat: 51.5, lon: -0.125 };
        vi.mocked(getPointForecastData).mockResolvedValue({ data: payload } as never);

        await fetchForecast(point, 'ecmwf', false);
        expect(getPointForecastData).toHaveBeenLastCalledWith('ecmwf', { ...point, interpolate: true }, undefined, { cache: false });
    });

    it('reads v3 field names, the selected time zone and preceding precipitation interval', () => {
        const result = normaliseWindyForecast(payload, 'ecmwf');

        expect(result.timeZone).toBe('Europe/London');
        expect(result.steps).toHaveLength(2);
        expect(result.steps[0]).toMatchObject({ timestamp: firstTime, precipMm: 0, gustKt: undefined });
        expect(result.steps[0].windKt).toBeCloseTo(14.0929);
        expect(result.steps[0].tempC).toBeCloseTo(2.12);
        expect(result.steps[1]).toMatchObject({ timestamp: secondTime, intervalHours: 3, precipMm: 0.48, convPrecipMm: 0.08 });
        expect(result.steps[1].gustKt).toBeCloseTo(22.879);
    });

    it('rejects missing times and gives a known fallback if the time zone is invalid', () => {
        expect(() => normaliseWindyForecast({}, 'gfs')).toThrow('no forecast times');
        expect(normaliseWindyForecast({ ...payload, celestial: { TZname: 'invalid' } }, 'gfs').timeZone).toBe('UTC');
    });
});
