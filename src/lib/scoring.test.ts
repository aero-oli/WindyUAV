import { describe, expect, it } from 'vitest';

import { defaultLimits, evaluateForecast, evaluateForecastPoint } from './scoring';

const step = { timestamp: 1, windKt: 8, gustKt: 10, precipMm: 0, tempC: 12 };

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
    });

    it('uses display units in the reason without changing the rating', () => {
        const result = evaluateForecastPoint({ ...step, gustKt: 25 }, defaultLimits, undefined, {
            wind: 'km/h', temperature: 'C', precipitation: 'mm',
        });

        expect(result.status).toBe('NO-GO');
        expect(result.reasons[0]).toBe('Gust 46.3 km/h > 40.744 km/h limit');
    });

    it('checks available CAPE and Kp while preserving an independent core weather rating', () => {
        expect(evaluateForecastPoint(step, defaultLimits).status).toBe('GO');
        expect(evaluateForecastPoint({ ...step, cape: 300 }, defaultLimits).status).toBe('NO-GO');

        const results = evaluateForecast([step, { ...step, timestamp: 4 * 3_600_000 }], defaultLimits, [
            { timestamp: 1, kp: 6, source: 'predicted' },
        ]);
        expect(results.map(result => result.status)).toEqual(['NO-GO', 'GO']);
        expect(results[1].kp).toBeUndefined();
    });

    it('requires cloud cover data when the profile has a cloud cover limit', () => {
        const result = evaluateForecastPoint(step, { ...defaultLimits, maxLowCloudCoverPercent: 80 });

        expect(result.status).toBe('INCOMPLETE');
        expect(result.reasons).toContain('Low cloud cover unavailable');
    });

    it('handles zero precipitation and negative temperature limits', () => {
        expect(evaluateForecastPoint(step, { ...defaultLimits, maxPrecipMm: 0 }).status).toBe('GO');
        expect(evaluateForecastPoint({ ...step, tempC: -10.1 }, {
            ...defaultLimits, minTempC: -30, maxTempC: -10,
        }).status).toBe('CAUTION');
    });
});
