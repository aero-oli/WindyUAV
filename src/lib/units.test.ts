import { describe, expect, it } from 'vitest';

import {
    displayToKnots,
    fahrenheitToCelsius,
    inchesToMillimeters,
    kelvinToCelsius,
    metersPerSecondToKnots,
    pascalToHectopascal,
    roundValue,
} from './units';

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

    it('converts display wind units back to knots', () => {
        expect(roundValue(displayToKnots(11.50779448, 'mph'))).toBe(10);
        expect(roundValue(displayToKnots(5.14444444, 'm/s'))).toBe(10);
    });

    it('converts editable display units back to internal units', () => {
        expect(roundValue(fahrenheitToCelsius(32))).toBe(0);
        expect(roundValue(inchesToMillimeters(1), 2)).toBe(25.4);
    });
});
