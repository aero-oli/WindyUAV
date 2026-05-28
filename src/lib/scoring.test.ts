import { describe, expect, it } from 'vitest';

import { defaultLimits, evaluateForecastPoint, worstStatus } from './scoring';

describe('scoring', () => {
    it('marks hard limit breaches as no-go', () => {
        const result = evaluateForecastPoint(
            { timestamp: 1, windKt: 12, gustKt: 25, precipMm: 0, tempC: 12, cape: 50 },
            defaultLimits,
        );

        expect(result.status).toBe('NO-GO');
        expect(result.reasons).toContain('gust 25 kt > 22 kt limit');
    });

    it('marks values near a hard limit as caution', () => {
        const result = evaluateForecastPoint(
            { timestamp: 1, windKt: 13, gustKt: 10, precipMm: 0, tempC: 12, cape: 50 },
            defaultLimits,
        );

        expect(result.status).toBe('CAUTION');
    });

    it('chooses the worst status across statuses', () => {
        expect(worstStatus(['GO', 'NO-GO', 'CAUTION'])).toBe('NO-GO');
    });
});
