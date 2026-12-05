import { defaultLimits } from './scoring';

import type { DisplayUnits, ForecastInterval, UavLimits, UavProfile, UavProfileState } from './types';

const LIMITS_STORAGE_KEY = 'windy-plugin-uav-forecast.limits.v1';
const PROFILE_STORAGE_KEY = 'windy-plugin-uav-forecast.profiles.v2';
const SELECTED_PROFILE_STORAGE_KEY = 'windy-plugin-uav-forecast.selectedProfile.v2';
const UNITS_STORAGE_KEY = 'windy-plugin-uav-forecast.units.v1';
const FORECAST_INTERVAL_STORAGE_KEY = 'windy-plugin-uav-forecast.interval.v1';
const DEFAULT_PROFILE_ID = 'default-uav';

export const defaultDisplayUnits: DisplayUnits = {
    wind: 'kt',
    temperature: 'C',
    precipitation: 'mm',
};

const numericKeys = [
    'maxWindKt',
    'maxGustKt',
    'maxPrecipMm',
    'minTempC',
    'maxTempC',
    'maxCape',
    'maxKp',
    'cautionMarginPercent',
] as const;

const createProfileId = (): string => {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
        return crypto.randomUUID();
    }

    return `profile-${Date.now()}-${Math.round(Math.random() * 100000)}`;
};

const sanitizeLimits = (value: Partial<UavLimits> | null | undefined): UavLimits => {
    const merged: UavLimits = { ...defaultLimits, ...(value ?? {}) };
    numericKeys.forEach(key => {
        if (!Number.isFinite(merged[key])) {
            merged[key] = defaultLimits[key];
        }
    });

    if (
        merged.maxLowCloudCoverPercent !== undefined &&
        !Number.isFinite(merged.maxLowCloudCoverPercent)
    ) {
        delete merged.maxLowCloudCoverPercent;
    }

    if (!merged.profileName.trim()) {
        merged.profileName = defaultLimits.profileName;
    }

    return merged;
};

const createDefaultProfile = (): UavProfile => ({
    ...defaultLimits,
    id: DEFAULT_PROFILE_ID,
    example: true,
});

export const isExampleProfile = (profile: UavProfile): boolean => {
    if (typeof profile.example === 'boolean') return profile.example;

    // Older versions saved the starter profile without an example flag.
    return profile.id === DEFAULT_PROFILE_ID && profile.profileName === defaultLimits.profileName &&
        profile.maxLowCloudCoverPercent === undefined && numericKeys.every(key => profile[key] === defaultLimits[key]);
};

const readStoredProfiles = (raw: string): UavProfile[] =>
    (JSON.parse(raw) as Partial<UavProfile>[] | null)
        ?.map(profile => ({ ...sanitizeLimits(profile), id: profile.id ?? createProfileId() }))
        .filter(profile => profile.id.trim().length > 0) ?? [];

const migrateLegacyProfile = (): UavProfile | null => {
    try {
        const raw = localStorage.getItem(LIMITS_STORAGE_KEY);
        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw) as Partial<UavLimits>;
        return { ...sanitizeLimits(parsed), id: createProfileId() };
    } catch {
        return null;
    }
};

export const loadProfileState = (): UavProfileState => {
    try {
        const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
        const profiles = raw ? readStoredProfiles(raw) : [];

        const usableProfiles = profiles.length > 0 ? profiles : [migrateLegacyProfile() ?? createDefaultProfile()];
        const selectedProfileId = localStorage.getItem(SELECTED_PROFILE_STORAGE_KEY);
        const selectedProfileExists = usableProfiles.some(profile => profile.id === selectedProfileId);

        return {
            profiles: usableProfiles,
            selectedProfileId: selectedProfileExists
                ? (selectedProfileId as string)
                : usableProfiles[0].id,
        };
    } catch {
        const profile = createDefaultProfile();
        return { profiles: [profile], selectedProfileId: profile.id };
    }
};

export const saveProfileState = ({ profiles, selectedProfileId }: UavProfileState): void => {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profiles));
    localStorage.setItem(SELECTED_PROFILE_STORAGE_KEY, selectedProfileId);
};

const readProfilesForUpdate = (fallback: UavProfile[]): UavProfile[] => {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    const stored = raw ? readStoredProfiles(raw) : [];
    return stored.length > 0 ? stored : fallback;
};

export const deleteProfile = (profileId: string, currentProfiles: UavProfile[]): UavProfileState => {
    const remaining = readProfilesForUpdate(currentProfiles).filter(profile => profile.id !== profileId);
    const profiles = remaining.length > 0 ? remaining : [createDefaultProfile()];
    const state = { profiles, selectedProfileId: profiles[0].id };
    saveProfileState(state);
    return state;
};

export const exportProfiles = (profiles: UavProfile[]): string =>
    JSON.stringify({ format: 'windyuav-profiles', version: 1, profiles }, null, 2);

const readImportedProfile = (value: unknown): UavProfile => {
    if (!value || typeof value !== 'object') {
        throw new Error('The file contains an invalid drone profile.');
    }

    const profile = value as UavProfile;
    const cloud = profile.maxLowCloudCoverPercent;
    if (
        typeof profile.id !== 'string' || !profile.id.trim() ||
        typeof profile.profileName !== 'string' || !profile.profileName.trim() ||
        numericKeys.some(key => !Number.isFinite(profile[key])) ||
        [profile.maxWindKt, profile.maxGustKt, profile.maxPrecipMm, profile.maxCape, profile.maxKp, profile.cautionMarginPercent]
            .some(limit => limit < 0) ||
        profile.maxKp > 9 || profile.cautionMarginPercent > 100 ||
        profile.minTempC > profile.maxTempC ||
        (cloud !== undefined && (!Number.isFinite(cloud) || cloud < 0 || cloud > 100)) ||
        (profile.example !== undefined && typeof profile.example !== 'boolean')
    ) {
        throw new Error('The file contains a drone profile with invalid limits or a missing name or ID.');
    }

    const imported: UavProfile = {
        id: profile.id,
        profileName: profile.profileName,
        maxWindKt: profile.maxWindKt,
        maxGustKt: profile.maxGustKt,
        maxPrecipMm: profile.maxPrecipMm,
        minTempC: profile.minTempC,
        maxTempC: profile.maxTempC,
        maxCape: profile.maxCape,
        maxKp: profile.maxKp,
        maxLowCloudCoverPercent: cloud,
        cautionMarginPercent: profile.cautionMarginPercent,
    };
    if (profile.example !== undefined || isExampleProfile(profile)) imported.example = isExampleProfile(profile);
    return imported;
};

const profileContents = (profile: UavProfile): string =>
    JSON.stringify([profile.profileName, ...numericKeys.map(key => profile[key]), profile.maxLowCloudCoverPercent, isExampleProfile(profile)]);

export const importProfiles = (text: string, currentProfiles: UavProfile[]) => {
    let data: { format?: unknown; version?: unknown; profiles?: unknown } | null;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error('The selected file is not valid JSON.');
    }
    if (data?.format !== 'windyuav-profiles' || data.version !== 1 || !Array.isArray(data.profiles)) {
        throw new Error('Choose a profile file exported by WindyUAV.');
    }

    const imported = data.profiles.map(readImportedProfile);
    const saved = readProfilesForUpdate(currentProfiles);
    const profiles = [...saved];
    const ids = new Set(profiles.map(profile => profile.id));
    const contents = new Set(profiles.map(profileContents));

    for (const profile of imported) {
        const content = profileContents(profile);
        if (contents.has(content)) continue;

        let id = profile.id;
        while (ids.has(id)) id = createProfileId();
        profiles.push({ ...profile, id });
        ids.add(id);
        contents.add(content);
    }

    const added = profiles.length - saved.length;
    if (added > 0) localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profiles));
    return { profiles, added, skipped: imported.length - added };
};

export const createProfile = (name = 'New UAV profile'): UavProfile => ({
    ...defaultLimits,
    id: createProfileId(),
    profileName: name,
});

export const loadLimits = (): UavLimits => {
    const { profiles, selectedProfileId } = loadProfileState();
    return profiles.find(profile => profile.id === selectedProfileId) ?? profiles[0] ?? defaultLimits;
};

export const saveLimits = (limits: UavLimits): void => {
    localStorage.setItem(LIMITS_STORAGE_KEY, JSON.stringify(limits));
};

export const loadDisplayUnits = (): DisplayUnits => {
    try {
        const raw = localStorage.getItem(UNITS_STORAGE_KEY);
        if (!raw) {
            return { ...defaultDisplayUnits };
        }

        const parsed = JSON.parse(raw) as Partial<DisplayUnits>;
        return {
            wind:
                parsed.wind === 'mph' || parsed.wind === 'km/h' || parsed.wind === 'm/s'
                    ? parsed.wind
                    : 'kt',
            temperature: parsed.temperature === 'F' ? 'F' : 'C',
            precipitation: parsed.precipitation === 'in' ? 'in' : 'mm',
        };
    } catch {
        return { ...defaultDisplayUnits };
    }
};

export const saveDisplayUnits = (units: DisplayUnits): void => {
    localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(units));
};

export const loadForecastInterval = (fallback: ForecastInterval): ForecastInterval => {
    try {
        const saved = localStorage.getItem(FORECAST_INTERVAL_STORAGE_KEY);
        if (saved === '1') return 1;
        if (saved === '3') return 3;
    } catch {
        // The forecast selector also works with storage disabled.
    }
    return fallback;
};

export const saveForecastInterval = (interval: ForecastInterval): void => {
    try {
        localStorage.setItem(FORECAST_INTERVAL_STORAGE_KEY, String(interval));
    } catch {
        // Keep using the selected interval for this panel session.
    }
};
