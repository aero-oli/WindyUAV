import { describe, expect, it } from 'vitest';

import { kelvinToCelsius, metersPerSecondToKnots, pascalToHectopascal, roundValue } from './units';

describe('unit conversions', () => {
    it('converts m/s to knots', () => {
        expect(roundValue(metersPerSecondToKnots(10))).toBe(19.4);
    });

    it('converts kelvin to celsius', () => {
        expect(roundValue(kelvinToCelsius(273.15))).toBe(0);
    });

    it('converts pascals to hPa', () => {
        expect(pascalToHectopascal(101325)).toBe(1013.25);
    });
});
