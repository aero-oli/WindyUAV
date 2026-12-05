import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultLimits } from './scoring';
import {
    deleteProfile, exportProfiles, importProfiles, isExampleProfile, loadForecastInterval, loadProfileState,
    saveForecastInterval, saveProfileState,
} from './storage';

const existing = { ...defaultLimits, id: 'saved', profileName: 'Existing drone' };
const incoming = { ...defaultLimits, id: 'other', profileName: 'Travel drone', maxWindKt: 19.125 };

beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => data.set(key, value),
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
});

it('uses the Windy forecast interval until the pilot saves a plugin preference', () => {
    expect(loadForecastInterval(1)).toBe(1);
    expect(loadForecastInterval(3)).toBe(3);
    saveForecastInterval(1);
    expect(loadForecastInterval(3)).toBe(1);
    saveForecastInterval(3);
    expect(loadForecastInterval(1)).toBe(3);
});

describe('profile deletion', () => {
    it('deletes only the named ID and selects a remaining saved profile', () => {
        const another = { ...incoming, id: 'another', profileName: existing.profileName };
        saveProfileState({ profiles: [existing, incoming, another], selectedProfileId: existing.id });

        const state = deleteProfile(existing.id, [existing]);

        expect(state).toEqual({ profiles: [incoming, another], selectedProfileId: incoming.id });
        expect(loadProfileState()).toEqual(state);
    });

    it('replaces the final saved profile with the default', () => {
        saveProfileState({ profiles: [existing], selectedProfileId: existing.id });

        const state = deleteProfile(existing.id, [existing]);

        expect(state).toEqual({
            profiles: [{ ...defaultLimits, id: 'default-uav', example: true }],
            selectedProfileId: 'default-uav',
        });
        expect(loadProfileState()).toEqual(state);
    });
});

describe('example profile', () => {
    const starter = { ...defaultLimits, id: 'default-uav' };

    it('recognises an old starter profile and respects confirmation or previously customised limits', () => {
        expect(isExampleProfile(starter)).toBe(true);
        expect(isExampleProfile({ ...starter, maxGustKt: 20 })).toBe(false);
        const confirmed = { ...starter, example: false };
        saveProfileState({ profiles: [confirmed], selectedProfileId: confirmed.id });
        expect(isExampleProfile(loadProfileState().profiles[0])).toBe(false);
    });

    it('preserves example and confirmed profiles during transfer, even if an ID changes', () => {
        const confirmed = { ...starter, example: false };
        const imported = importProfiles(exportProfiles([confirmed, starter]), []);
        expect(imported.profiles.map(isExampleProfile)).toEqual([false, true]);
        expect(imported.profiles[1].id).not.toBe(starter.id);
        expect(importProfiles(exportProfiles([confirmed, starter]), imported.profiles).added).toBe(0);
    });
});

describe('profile transfer', () => {
    it('appends a profile to the latest saved list and preserves the active selection', () => {
        const second = { ...existing, id: 'second', profileName: 'Saved in another tab' };
        saveProfileState({ profiles: [existing, second], selectedProfileId: second.id });

        expect(importProfiles(exportProfiles([incoming]), [existing])).toMatchObject({ added: 1, skipped: 0 });
        expect(loadProfileState()).toEqual({ profiles: [existing, second, incoming], selectedProfileId: second.id });
    });

    it('keeps differing profiles with the same ID and skips identical profiles on repeat import', () => {
        const changed = { ...existing, maxWindKt: 30 };
        const file = exportProfiles([existing, changed]);
        const result = importProfiles(file, [existing]);

        expect(result).toMatchObject({ added: 1, skipped: 1 });
        expect(result.profiles[0]).toEqual(existing);
        expect(result.profiles[1]).toMatchObject({ profileName: existing.profileName, maxWindKt: 30 });
        expect(result.profiles[1].id).not.toBe(existing.id);
        expect(importProfiles(file, result.profiles)).toMatchObject({ added: 0, skipped: 2 });
        expect(loadProfileState().profiles).toEqual(result.profiles);
    });

    it('rejects the whole file before writing if any profile is invalid', () => {
        saveProfileState({ profiles: [existing], selectedProfileId: existing.id });
        const file = exportProfiles([incoming, { ...incoming, maxKp: 10 }]);

        expect(() => importProfiles(file, [existing])).toThrow('invalid limits');
        expect(() => importProfiles('{', [existing])).toThrow('not valid JSON');
        expect(() => importProfiles(JSON.stringify([incoming]), [existing])).toThrow('exported by WindyUAV');
        expect(loadProfileState()).toEqual({ profiles: [existing], selectedProfileId: existing.id });
    });
});
