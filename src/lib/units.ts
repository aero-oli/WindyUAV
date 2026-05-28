const MS_TO_KT = 1.9438444924406;
const KT_TO_MPH = 1.150779448;
const KT_TO_KMH = 1.852;
const KT_TO_MS = 0.514444444;
const MM_TO_IN = 0.0393700787;

export const metersPerSecondToKnots = (value: number): number => value * MS_TO_KT;

export const kelvinToCelsius = (value: number): number => value - 273.15;

export const pascalToHectopascal = (value: number): number => value / 100;

export const celsiusToFahrenheit = (value: number): number => value * 1.8 + 32;

export const fahrenheitToCelsius = (value: number): number => (value - 32) / 1.8;

export const millimetersToInches = (value: number): number => value * MM_TO_IN;

export const inchesToMillimeters = (value: number): number => value / MM_TO_IN;

export const knotsToDisplay = (value: number, unit: 'kt' | 'mph' | 'km/h' | 'm/s'): number => {
    switch (unit) {
        case 'mph':
            return value * KT_TO_MPH;
        case 'km/h':
            return value * KT_TO_KMH;
        case 'm/s':
            return value * KT_TO_MS;
        case 'kt':
            return value;
    }
};

export const displayToKnots = (value: number, unit: 'kt' | 'mph' | 'km/h' | 'm/s'): number => {
    switch (unit) {
        case 'mph':
            return value / KT_TO_MPH;
        case 'km/h':
            return value / KT_TO_KMH;
        case 'm/s':
            return value / KT_TO_MS;
        case 'kt':
            return value;
    }
};

export const roundValue = (value: number, decimals = 1): number => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

export const asFiniteNumber = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
