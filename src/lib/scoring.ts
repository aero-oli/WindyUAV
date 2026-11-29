import { celsiusToFahrenheit, knotsToDisplay, millimetersToInches } from './units';

import type {
    DisplayUnits,
    EvaluatedForecastPoint,
    ForecastPoint,
    KpPoint,
    SuitabilityStatus,
    UavLimits,
} from './types';

export const defaultLimits: UavLimits = {
    profileName: 'Default UAV',
    maxWindKt: 15,
    maxGustKt: 22,
    maxPrecipMm: 0.2,
    minTempC: 0,
    maxTempC: 35,
    maxCape: 200,
    maxKp: 4,
    cautionMarginPercent: 15,
};

const statusRank: Record<SuitabilityStatus, number> = {
    GO: 0,
    CAUTION: 1,
    INCOMPLETE: 2,
    'NO-GO': 3,
};

interface Check {
    status: SuitabilityStatus;
    reason?: string;
}

const format = (value: number, unit: string): string =>
    [Number(value.toFixed(3)), unit].filter(part => part !== '').join(' ');

const checkLimit = (
    label: string,
    value: number | undefined,
    limit: number,
    display: (value: number) => string,
    marginPercent: number,
    bound: 'max' | 'min' = 'max',
): Check => {
    if (value === undefined || !Number.isFinite(value)) {
        return { status: 'INCOMPLETE', reason: `${label} unavailable` };
    }

    const distance = bound === 'max' ? limit - value : value - limit;
    if (distance < 0) {
        const comparison = bound === 'max' ? '>' : '<';
        return {
            status: 'NO-GO',
            reason: `${label} ${display(value)} ${comparison} ${display(limit)} limit`,
        };
    }

    const margin = Math.abs(limit) * (marginPercent / 100);
    if (margin > 0 && distance <= margin) {
        return {
            status: 'CAUTION',
            reason: `${label} ${display(value)} near ${display(limit)} limit`,
        };
    }

    return { status: 'GO' };
};

export const evaluateForecastPoint = (
    point: ForecastPoint,
    limits: UavLimits,
    kp?: KpPoint,
    units?: DisplayUnits,
): EvaluatedForecastPoint => {
    const margin = limits.cautionMarginPercent;
    const windUnit = units?.wind ?? 'kt';
    const wind = (value: number) => format(knotsToDisplay(value, windUnit), windUnit);
    const temperature = (value: number) =>
        units?.temperature === 'F' ? format(celsiusToFahrenheit(value), '°F') : format(value, '°C');
    const precipitation = (value: number) =>
        units?.precipitation === 'in' ? format(millimetersToInches(value), 'in') : format(value, 'mm');
    const checks = [
        checkLimit('Wind', point.windKt, limits.maxWindKt, wind, margin),
        checkLimit('Gust', point.gustKt, limits.maxGustKt, wind, margin),
        checkLimit('Precipitation', point.precipMm, limits.maxPrecipMm, precipitation, margin),
        checkLimit('Temperature', point.tempC, limits.minTempC, temperature, margin, 'min'),
        checkLimit('Temperature', point.tempC, limits.maxTempC, temperature, margin),
    ];

    if (point.cape !== undefined) {
        checks.push(checkLimit('CAPE', point.cape, limits.maxCape, value => format(value, 'J/kg'), margin));
    }
    if (kp) {
        checks.push(checkLimit('Kp', kp.kp, limits.maxKp, value => format(value, ''), margin));
    }
    if (limits.maxLowCloudCoverPercent !== undefined) {
        checks.push(
            checkLimit('Low cloud cover', point.lowCloudCoverPercent, limits.maxLowCloudCoverPercent, value => format(value, '%'), margin),
        );
    }

    if ((point.convPrecipMm ?? 0) > 0) {
        checks.push({
            status: 'CAUTION',
            reason: 'Showery precipitation forecast',
        });
    }

    checks.sort((a, b) => statusRank[b.status] - statusRank[a.status]);
    const reasons = [...new Set(checks.flatMap(check => (check.reason ? [check.reason] : [])))];

    return {
        ...point,
        kp,
        status: checks[0].status,
        reasons,
    };
};

export const evaluateForecast = (
    points: ForecastPoint[],
    limits: UavLimits,
    kpPoints: KpPoint[] = [],
    units?: DisplayUnits,
): EvaluatedForecastPoint[] =>
    points.map(point => evaluateForecastPoint(point, limits, nearestKpPoint(point.timestamp, kpPoints), units));

export const nearestKpPoint = (timestamp: number, kpPoints: KpPoint[]): KpPoint | undefined => {
    const maxDistanceMs = 3 * 60 * 60 * 1000;
    return kpPoints.reduce<KpPoint | undefined>((nearest, point) => {
        const distance = Math.abs(point.timestamp - timestamp);
        if (distance > maxDistanceMs) {
            return nearest;
        }

        if (!nearest || distance < Math.abs(nearest.timestamp - timestamp)) {
            return point;
        }

        return nearest;
    }, undefined);
};
