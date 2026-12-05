import { describe, expect, it } from 'vitest';

import { defaultLimits, evaluateForecast, evaluateForecastPoint, findNextForecastWindow } from './scoring';
import type { ForecastPoint, KpPoint } from './types';

const step = { timestamp: 1, windKt: 8, gustKt: 10, precipMm: 0, tempC: 12 };
const hour = 3_600_000;

describe('scoring', () => {
    it('marks hard limit breaches as no-go', () => {
        const result = evaluateForecastPoint(
            { timestamp: 1, windKt: 12, gustKt: 25, precipMm: 0, tempC: 12, cape: 50 },
            defaultLimits,
        );

        expect(result.status).toBe('NO-GO');
        expect(result.reasons[0]).toBe('Gust 25 kt > 22 kt limit');
    });

    it('marks values near a hard limit as caution', () => {
        const result = evaluateForecastPoint(
            { timestamp: 1, windKt: 13, gustKt: 10, precipMm: 0, tempC: 12, cape: 50 },
            defaultLimits,
        );

        expect(result.status).toBe('CAUTION');
    });

    it('marks missing core weather data as incomplete', () => {
        const result = evaluateForecastPoint({ timestamp: 1 }, defaultLimits);

        expect(result.status).toBe('INCOMPLETE');
        expect(result.reasons).toContain('Gust unavailable');
    });

    it('puts a known breach ahead of missing data', () => {
        const result = evaluateForecastPoint({ timestamp: 1, gustKt: 25 }, defaultLimits);

        expect(result.status).toBe('NO-GO');
        expect(result.reasons[0]).toBe('Gust 25 kt > 22 kt limit');
        expect(result.reasons).toContain('Wind unavailable');
        expect(result.missingChecks).toEqual(['Wind', 'Precipitation', 'Temperature']);
    });

    it('uses display units in the reason without changing the rating', () => {
        const result = evaluateForecastPoint({ ...step, gustKt: 25 }, defaultLimits, undefined, {
            wind: 'km/h', temperature: 'C', precipitation: 'mm',
        });

        expect(result.status).toBe('NO-GO');
        expect(result.reasons[0]).toBe('Gust 46.3 km/h > 40.744 km/h limit');
    });

    it('checks available CAPE and keeps Kp advisory', () => {
        expect(evaluateForecastPoint(step, defaultLimits).status).toBe('GO');
        expect(evaluateForecastPoint({ ...step, cape: 300 }, defaultLimits).status).toBe('NO-GO');

        const kp: KpPoint = { timestamp: 0, kp: 6, source: 'predicted' };
        const result = evaluateForecastPoint(step, defaultLimits, kp);
        expect(result).toMatchObject({ status: 'GO', reasons: [], kp });
    });

    it('uses Kp only for the NOAA period containing the forecast time', () => {
        const kp: KpPoint = { timestamp: 3 * hour, kp: 6, source: 'predicted' };
        const points = [2, 3, 5, 6].map(h => ({ ...step, timestamp: h * hour }));
        expect(evaluateForecast(points, defaultLimits, [kp]).map(point => point.kp)).toEqual([
            undefined, kp, kp, undefined,
        ]);
    });

    it('rates equal average rain consistently across one- and three-hour samples', () => {
        const points = [
            { ...step, intervalHours: 1, precipMm: 0.1 },
            { ...step, intervalHours: 3, precipMm: 0.3 },
        ];
        const results = evaluateForecast(points, defaultLimits);
        expect(results.map(point => point.status)).toEqual(['NO-GO', 'NO-GO']);
        expect(results.map(point => point.reasons[0])).toEqual(Array(2).fill('Avg. precipitation 0.1 mm/h > 0.0667 mm/h limit'));
        const atLimit = evaluateForecast(points, { ...defaultLimits, maxPrecipMm: 0.3 });
        expect(atLimit.map(point => point.status)).toEqual(['CAUTION', 'CAUTION']);
    });

    it('requires the interval for a positive rain rate but can apply a dry-only limit without it', () => {
        const rainy = { ...step, precipMm: 0.01 };
        expect(evaluateForecastPoint(rainy, defaultLimits)).toMatchObject({
            status: 'INCOMPLETE', reasons: ['Precipitation interval unavailable'],
        });
        const dryOnly = { ...defaultLimits, maxPrecipMm: 0 };
        expect(evaluateForecastPoint(rainy, dryOnly).status).toBe('NO-GO');
        expect(evaluateForecastPoint({ ...step, convPrecipMm: 0.01 }, dryOnly).status).toBe('NO-GO');
    });

    it('requires cloud cover data when the profile has a cloud cover limit', () => {
        const result = evaluateForecastPoint(step, { ...defaultLimits, maxLowCloudCoverPercent: 80 });

        expect(result.status).toBe('INCOMPLETE');
        expect(result.reasons).toContain('Low cloud cover unavailable');
        expect(result.missingChecks).toEqual(['Low cloud cover']);
    });

    it('handles zero precipitation and negative temperature limits', () => {
        expect(evaluateForecastPoint(step, { ...defaultLimits, maxPrecipMm: 0 }).status).toBe('GO');
        expect(evaluateForecastPoint({ ...step, tempC: -10.1 }, {
            ...defaultLimits, minTempC: -30, maxTempC: -10,
        }).status).toBe('CAUTION');
    });
});

describe('next forecast window', () => {
    const atHour = (h: number, overrides: Partial<ForecastPoint> = {}): ForecastPoint => ({
        ...step, timestamp: h * hour, intervalHours: 1, ...overrides,
    });

    it('groups consecutive passing samples across midnight and stops at a limit breach', () => {
        const points = [
            atHour(22, { gustKt: 30 }), atHour(23), atHour(24), atHour(25, { gustKt: 30 }), atHour(26),
        ];
        expect(findNextForecastWindow(evaluateForecast(points, defaultLimits))).toMatchObject({
            start: 23 * hour, end: 24 * hour, intervals: new Set([1]),
            ending: { kind: 'rating', step: { timestamp: 25 * hour, status: 'NO-GO' } },
        });
    });

    it('keeps an isolated time separate from passing times beyond a forecast gap', () => {
        const points = [atHour(12), atHour(15), atHour(16)];
        expect(findNextForecastWindow(evaluateForecast(points, defaultLimits))).toEqual({
            start: 12 * hour, end: 12 * hour, intervals: new Set(), ending: { kind: 'gap' },
        });
        expect(findNextForecastWindow(evaluateForecast([atHour(12, { windKt: undefined })], defaultLimits))).toBeUndefined();
    });

    it('skips night samples and explains the daylight cutoff between readings', () => {
        const points = [5, 8, 11, 14, 17].map(h => atHour(h, { intervalHours: 3 }));
        const daylight = { sunrise: 9 * hour, sunset: 16 * hour };
        const byTime = new Map(points.map(point => [point.timestamp, daylight]));
        expect(findNextForecastWindow(evaluateForecast(points, defaultLimits), byTime)).toEqual({
            start: 11 * hour, end: 14 * hour, intervals: new Set([3]),
            ending: { kind: 'sunset', timestamp: 16 * hour },
        });
    });

    it('keeps daytime samples apart when a short night starts after midnight between them', () => {
        const points = [atHour(23), atHour(26, { intervalHours: 3 })];
        const byTime = new Map([
            [23 * hour, { polarDay: true }],
            [26 * hour, { sunset: 24.5 * hour, sunrise: 25 * hour }],
        ]);
        expect(findNextForecastWindow(evaluateForecast(points, defaultLimits), byTime)).toMatchObject({
            start: 23 * hour, end: 23 * hour, ending: { kind: 'sunset', timestamp: 24.5 * hour },
        });
    });
});
