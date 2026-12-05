import { describe, expect, it, vi } from 'vitest';

import { fetchForecast, normaliseWindyForecast, readWindyForecastInterval, selectForecastModel } from './forecast';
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
        windDir: [186.37, 178.18],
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

    it.each([true, false])('uses the current Windy interval preference when it is %s', hourly => {
        const get = vi.fn().mockReturnValueOnce(hourly);

        expect(readWindyForecastInterval(get)).toBe(hourly ? 1 : 3);
        expect(get).toHaveBeenCalledExactlyOnceWith('detailDefault1h');
    });

    it('falls back to the older interval preference when the current key throws', () => {
        const get = vi.fn().mockImplementationOnce(() => { throw new TypeError('Unknown store key'); }).mockReturnValueOnce(true);

        expect(readWindyForecastInterval(get)).toBe(1);
        expect(get).toHaveBeenNthCalledWith(2, 'detail1h');
    });

    it('defaults to three hours when Windy has neither interval preference', () => {
        const get = () => { throw new TypeError('Unknown store key'); };

        expect(readWindyForecastInterval(get)).toBe(3);
    });

    it.each([1, 3] as const)('requests %i-hour steps without the legacy detail include', async interval => {
        const point = { lat: 51.5, lon: -0.125 };
        vi.mocked(getPointForecastData).mockResolvedValue({ data: payload } as never);

        await expect(fetchForecast(point, 'ecmwf', interval)).resolves.toMatchObject({
            modelLabel: 'ECMWF', steps: [expect.anything(), expect.objectContaining({ intervalHours: 3 })],
        });
        expect(getPointForecastData).toHaveBeenCalledWith('ecmwf', { ...point, interpolate: true, step: interval }, undefined, { cache: true });
    });

    it('bypasses Windy’s forecast cache on a manual retry', async () => {
        const point = { lat: 51.5, lon: -0.125 };
        vi.mocked(getPointForecastData).mockResolvedValue({ data: payload } as never);

        await fetchForecast(point, 'ecmwf', 1, false);
        expect(getPointForecastData).toHaveBeenLastCalledWith('ecmwf', { ...point, interpolate: true, step: 1 }, undefined, { cache: false });
    });

    it('reads v3 field names, the selected time zone and preceding precipitation interval', () => {
        const result = normaliseWindyForecast(payload, 'ecmwf');

        expect(result.timeZone).toBe('Europe/London');
        expect(result.steps).toHaveLength(2);
        expect(result.steps[0]).toMatchObject({ timestamp: firstTime, precipMm: 0, gustKt: undefined });
        expect(result.steps[0].windKt).toBeCloseTo(14.0929);
        expect(result.steps[0].windDirectionDeg).toBe(186.37);
        expect(result.steps[0].tempC).toBeCloseTo(2.12);
        expect(result.steps[1]).toMatchObject({ timestamp: secondTime, intervalHours: 3, precipMm: 0.48, convPrecipMm: 0.08 });
        expect(result.steps[1].gustKt).toBeCloseTo(22.879);
    });

    it('accepts north at either end of the compass and ignores invalid or missing wind directions', () => {
        const data = { ...payload.data, ts: [0, 1, 2, 3, 4], windDir: [0, 360, -1, 361, null] };
        const result = normaliseWindyForecast({ ...payload, data }, 'ecmwf');
        expect(result.steps.map(step => step.windDirectionDeg)).toEqual([0, 0, undefined, undefined, undefined]);
    });

    it('uses the reported interval at the start and through a gap in an hourly forecast', () => {
        const result = normaliseWindyForecast({ ...payload, header: { model: 'ECMWF', step: 1 } }, 'ecmwf');
        expect(result.steps.map(step => step.intervalHours)).toEqual([1, 1]);
    });

    it('leaves a three-hour gap in otherwise hourly data unknown without an interval from Windy', () => {
        const data = { ...payload.data, ts: [firstTime, firstTime + 3_600_000, firstTime + 4 * 3_600_000] };
        const result = normaliseWindyForecast({ ...payload, data }, 'ecmwf');
        expect(result.steps.map(step => step.intervalHours)).toEqual([undefined, 1, undefined]);
    });

    it('rejects missing times and gives a known fallback if the time zone is invalid', () => {
        expect(() => normaliseWindyForecast({}, 'gfs')).toThrow('no forecast times');
        expect(normaliseWindyForecast({ ...payload, celestial: { TZname: 'invalid' } }, 'gfs').timeZone).toBe('UTC');
    });
});
