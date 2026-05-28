import { defaultLimits } from './scoring';

import type { DisplayUnits, UavLimits } from './types';

const LIMITS_STORAGE_KEY = 'windy-plugin-uav-forecast.limits.v1';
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

export const loadLimits = (): UavLimits => {
    try {
        const raw = localStorage.getItem(LIMITS_STORAGE_KEY);
        if (!raw) {
            return { ...defaultLimits };
        }

        const parsed = JSON.parse(raw) as Partial<UavLimits>;
        const merged: UavLimits = { ...defaultLimits, ...parsed };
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

        return merged;
    } catch {
        return { ...defaultLimits };
    }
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
