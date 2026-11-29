import {
    celsiusToFahrenheit,
    displayToKnots,
    fahrenheitToCelsius,
    inchesToMillimeters,
    knotsToDisplay,
    millimetersToInches,
    roundValue,
} from './units';

import type { DisplayUnits, UavProfile } from './types';

export interface ProfileInputs {
    name: string;
    wind: number | null;
    gust: number | null;
    precipitation: number | null;
    minTemperature: number | null;
    maxTemperature: number | null;
    cape: number | null;
    kp: number | null;
    lowCloud: number | null;
    margin: number | null;
}

export const profileToInputs = (profile: UavProfile, units: DisplayUnits): ProfileInputs => ({
    name: profile.profileName,
    wind: roundValue(knotsToDisplay(profile.maxWindKt, units.wind), 6),
    gust: roundValue(knotsToDisplay(profile.maxGustKt, units.wind), 6),
    precipitation: units.precipitation === 'in'
        ? roundValue(millimetersToInches(profile.maxPrecipMm), 6)
        : profile.maxPrecipMm,
    minTemperature: units.temperature === 'F'
        ? roundValue(celsiusToFahrenheit(profile.minTempC), 6)
        : profile.minTempC,
    maxTemperature: units.temperature === 'F'
        ? roundValue(celsiusToFahrenheit(profile.maxTempC), 6)
        : profile.maxTempC,
    cape: profile.maxCape,
    kp: profile.maxKp,
    lowCloud: profile.maxLowCloudCoverPercent ?? null,
    margin: profile.cautionMarginPercent,
});

const limit = (value: number | null, label: string, minimum = 0, maximum = Infinity): number => {
    if (value === null || !Number.isFinite(value) || value < minimum || value > maximum) {
        throw new Error(`Enter a valid ${label}.`);
    }
    return value;
};

export const inputsToProfile = (inputs: ProfileInputs, profile: UavProfile, units: DisplayUnits): UavProfile => {
    const original = profileToInputs(profile, units);
    const profileName = inputs.name.trim();
    if (!profileName) {
        throw new Error('Enter a profile name.');
    }

    const wind = limit(inputs.wind, 'wind limit');
    const gust = limit(inputs.gust, 'gust limit');
    const precipitation = limit(inputs.precipitation, 'precipitation limit');
    const min = limit(inputs.minTemperature, 'minimum temperature', -Infinity);
    const max = limit(inputs.maxTemperature, 'maximum temperature', -Infinity);
    const minTempC = min === original.minTemperature
        ? profile.minTempC
        : units.temperature === 'F' ? fahrenheitToCelsius(min) : min;
    const maxTempC = max === original.maxTemperature
        ? profile.maxTempC
        : units.temperature === 'F' ? fahrenheitToCelsius(max) : max;
    if (minTempC > maxTempC) {
        throw new Error('Minimum temperature must be at or below maximum temperature.');
    }

    const windKt = wind === original.wind ? profile.maxWindKt : displayToKnots(wind, units.wind);
    const gustKt = gust === original.gust ? profile.maxGustKt : displayToKnots(gust, units.wind);
    const precipitationMm = precipitation === original.precipitation
        ? profile.maxPrecipMm
        : units.precipitation === 'in' ? inchesToMillimeters(precipitation) : precipitation;

    return {
        id: profile.id,
        profileName,
        maxWindKt: limit(windKt, 'wind limit'),
        maxGustKt: limit(gustKt, 'gust limit'),
        maxPrecipMm: limit(precipitationMm, 'precipitation limit'),
        minTempC,
        maxTempC,
        maxCape: limit(inputs.cape, 'CAPE limit'),
        maxKp: limit(inputs.kp, 'Kp limit', 0, 9),
        maxLowCloudCoverPercent: inputs.lowCloud === null ? undefined : limit(inputs.lowCloud, 'low cloud limit', 0, 100),
        cautionMarginPercent: limit(inputs.margin, 'caution margin', 0, 100),
    };
};
