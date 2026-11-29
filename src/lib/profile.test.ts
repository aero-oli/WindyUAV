import { describe, expect, it } from 'vitest';

import { inputsToProfile, profileToInputs } from './profile';
import { defaultLimits } from './scoring';

import type { DisplayUnits } from './types';

const profile = { ...defaultLimits, id: 'saved-1' };
const imperial: DisplayUnits = { wind: 'mph', temperature: 'F', precipitation: 'in' };

describe('profile settings', () => {
    it('preserves the exact stored values when saving untouched converted inputs', () => {
        const inputs = profileToInputs(profile, imperial);

        expect(inputs.precipitation).toBe(0.007874);
        expect(inputsToProfile(inputs, profile, imperial)).toEqual(profile);
    });

    it('converts only changed fields and clears the optional cloud limit', () => {
        const existingProfile = { ...profile, maxLowCloudCoverPercent: 80 };
        const inputs = profileToInputs(existingProfile, imperial);
        const saved = inputsToProfile({ ...inputs, precipitation: 0.01, lowCloud: null }, existingProfile, imperial);

        expect(saved.maxPrecipMm).toBeCloseTo(0.254);
        expect(saved.maxWindKt).toBe(profile.maxWindKt);
        expect(saved.maxLowCloudCoverPercent).toBeUndefined();
    });

    it('rejects a blank required limit or inverted temperatures', () => {
        const inputs = profileToInputs(profile, imperial);

        expect(() => inputsToProfile({ ...inputs, wind: null }, profile, imperial)).toThrow('wind limit');
        expect(() => inputsToProfile({ ...inputs, minTemperature: 100 }, profile, imperial)).toThrow('Minimum temperature');
    });
});
