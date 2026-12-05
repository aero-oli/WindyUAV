import { celsiusToFahrenheit, knotsToDisplay, millimetersToInches } from './units';

import type {
    DisplayUnits,
    EvaluatedForecastPoint,
    ForecastPoint,
    KpPoint,
    PrecipDisplayUnit,
    SuitabilityStatus,
    UavLimits,
} from './types';

export const precipitationLimitHours = 3;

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

const checkPrecipitation = (point: ForecastPoint, limits: UavLimits, unit: PrecipDisplayUnit): Check => {
    const { precipMm, convPrecipMm, intervalHours } = point;
    if (limits.maxPrecipMm === 0 && ((precipMm ?? 0) > 0 || (convPrecipMm ?? 0) > 0)) {
        return { status: 'NO-GO', reason: 'Precipitation forecast · Dry conditions required' };
    }
    if (precipMm === undefined || !Number.isFinite(precipMm) || precipMm < 0) {
        return { status: 'INCOMPLETE', reason: 'Precipitation unavailable' };
    }
    if (precipMm === 0) return { status: 'GO' };
    if (intervalHours !== 1 && intervalHours !== 3) {
        return { status: 'INCOMPLETE', reason: 'Precipitation interval unavailable' };
    }

    const rate = (mmPerHour: number) => {
        const value = unit === 'in' ? millimetersToInches(mmPerHour) : mmPerHour;
        return `${Number(value.toPrecision(3))} ${unit}/h`;
    };
    // Avoid rounding noise when an hourly sample lands exactly on a converted three-hour limit.
    const average = (amount: number, hours: number) => Number((amount / hours).toPrecision(15));
    return checkLimit(
        'Avg. precipitation', average(precipMm, intervalHours), average(limits.maxPrecipMm, precipitationLimitHours),
        rate, limits.cautionMarginPercent,
    );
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
    const checks = [
        checkLimit('Wind', point.windKt, limits.maxWindKt, wind, margin),
        checkLimit('Gust', point.gustKt, limits.maxGustKt, wind, margin),
        checkPrecipitation(point, limits, units?.precipitation ?? 'mm'),
        checkLimit('Temperature', point.tempC, limits.minTempC, temperature, margin, 'min'),
        checkLimit('Temperature', point.tempC, limits.maxTempC, temperature, margin),
    ];

    if (point.cape !== undefined) {
        checks.push(checkLimit('CAPE', point.cape, limits.maxCape, value => format(value, 'J/kg'), margin));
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
    points.map(point => evaluateForecastPoint(point, limits, kpForTime(point.timestamp, kpPoints), units));

const kpForTime = (timestamp: number, kpPoints: KpPoint[]): KpPoint | undefined =>
    kpPoints.find(point => timestamp >= point.timestamp && timestamp < point.timestamp + 3 * 3_600_000);

export const findNextForecastWindow = (steps: EvaluatedForecastPoint[]) => {
    const firstIndex = steps.findIndex(step => step.status === 'GO');
    if (firstIndex === -1) return undefined;

    const start = steps[firstIndex].timestamp;
    let end = start;
    const intervals = new Set<number>();
    for (const step of steps.slice(firstIndex + 1)) {
        const { intervalHours, timestamp, status } = step;
        if (status !== 'GO' || !intervalHours || timestamp - end !== intervalHours * 3_600_000) break;
        end = timestamp;
        intervals.add(intervalHours);
    }
    return { start, end, intervals };
};
