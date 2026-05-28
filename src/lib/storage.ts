import { defaultLimits } from './scoring';

import type { DisplayUnits, UavLimits, UavProfile, UavProfileState } from './types';

const LIMITS_STORAGE_KEY = 'windy-plugin-uav-forecast.limits.v1';
const PROFILE_STORAGE_KEY = 'windy-plugin-uav-forecast.profiles.v2';
const SELECTED_PROFILE_STORAGE_KEY = 'windy-plugin-uav-forecast.selectedProfile.v2';
const UNITS_STORAGE_KEY = 'windy-plugin-uav-forecast.units.v1';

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
    id: 'default-uav',
});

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
        const parsed = raw ? (JSON.parse(raw) as Partial<UavProfile>[]) : null;
        const profiles =
            parsed
                ?.map(profile => ({ ...sanitizeLimits(profile), id: profile.id ?? createProfileId() }))
                .filter(profile => profile.id.trim().length > 0) ?? [];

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
