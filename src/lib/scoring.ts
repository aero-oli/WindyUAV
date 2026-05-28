import type {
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
    'NO-GO': 2,
};

export const worstStatus = (statuses: SuitabilityStatus[]): SuitabilityStatus =>
    statuses.reduce<SuitabilityStatus>(
        (worst, status) => (statusRank[status] > statusRank[worst] ? status : worst),
        'GO',
    );

const format = (value: number, decimals = 1): string => value.toFixed(decimals).replace(/\.0$/, '');

const upperLimitStatus = (
    label: string,
    value: number | undefined,
    limit: number,
    unit: string,
    cautionMarginPercent: number,
): { status: SuitabilityStatus; reasons: string[] } => {
    if (value === undefined) {
        return { status: 'GO', reasons: [] };
    }

    if (value > limit) {
        return {
            status: 'NO-GO',
            reasons: [`${label} ${format(value)} ${unit} > ${format(limit)} ${unit} limit`],
        };
    }

    const cautionThreshold = limit * (1 - cautionMarginPercent / 100);
    if (value >= cautionThreshold) {
        return {
            status: 'CAUTION',
            reasons: [
                `${label} ${format(value)} ${unit} within ${format(cautionMarginPercent, 0)}% of ${format(
                    limit,
                )} ${unit} limit`,
            ],
        };
    }

    return { status: 'GO', reasons: [] };
};

const lowerLimitStatus = (
    label: string,
    value: number | undefined,
    limit: number,
    unit: string,
    cautionMarginPercent: number,
): { status: SuitabilityStatus; reasons: string[] } => {
    if (value === undefined) {
        return { status: 'GO', reasons: [] };
    }

    if (value < limit) {
        return {
            status: 'NO-GO',
            reasons: [`${label} ${format(value)} ${unit} < ${format(limit)} ${unit} limit`],
        };
    }

    const cautionThreshold = limit + Math.abs(limit || 1) * (cautionMarginPercent / 100);
    if (value <= cautionThreshold) {
        return {
            status: 'CAUTION',
            reasons: [
                `${label} ${format(value)} ${unit} within ${format(cautionMarginPercent, 0)}% of ${format(
                    limit,
                )} ${unit} lower limit`,
            ],
        };
    }

    return { status: 'GO', reasons: [] };
};

export const evaluateForecastPoint = (
    point: ForecastPoint,
    limits: UavLimits,
    kp?: KpPoint,
): EvaluatedForecastPoint => {
    const checks = [
        upperLimitStatus('wind', point.windKt, limits.maxWindKt, 'kt', limits.cautionMarginPercent),
        upperLimitStatus('gust', point.gustKt, limits.maxGustKt, 'kt', limits.cautionMarginPercent),
        upperLimitStatus(
            'precipitation',
            point.precipMm,
            limits.maxPrecipMm,
            'mm',
            limits.cautionMarginPercent,
        ),
        lowerLimitStatus(
            'temperature',
            point.tempC,
            limits.minTempC,
            'C',
            limits.cautionMarginPercent,
        ),
        upperLimitStatus(
            'temperature',
            point.tempC,
            limits.maxTempC,
            'C',
            limits.cautionMarginPercent,
        ),
        upperLimitStatus('CAPE', point.cape, limits.maxCape, 'J/kg', limits.cautionMarginPercent),
        upperLimitStatus('Kp', kp?.kp, limits.maxKp, '', limits.cautionMarginPercent),
    ];

    if (limits.maxLowCloudCoverPercent !== undefined) {
        checks.push(
            upperLimitStatus(
                'low cloud cover',
                point.lowCloudCoverPercent,
                limits.maxLowCloudCoverPercent,
                '%',
                limits.cautionMarginPercent,
            ),
        );
    }

    if ((point.convPrecipMm ?? 0) > 0) {
        checks.push({
            status: 'CAUTION',
            reasons: [`convective precipitation present (${format(point.convPrecipMm ?? 0)} mm)`],
        });
    }

    const reasons = checks.flatMap(check => check.reasons);
    const status = worstStatus(checks.map(check => check.status));

    return {
        ...point,
        kp,
        status,
        reasons: reasons.length > 0 ? reasons : ['All configured weather checks are inside limits'],
    };
};

export const evaluateForecast = (
    points: ForecastPoint[],
    limits: UavLimits,
    kpPoints: KpPoint[] = [],
): EvaluatedForecastPoint[] =>
    points.map(point => evaluateForecastPoint(point, limits, nearestKpPoint(point.timestamp, kpPoints)));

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
