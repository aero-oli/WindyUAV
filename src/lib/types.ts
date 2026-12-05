import type { Daylight } from './daylight';

export type SuitabilityStatus = 'GO' | 'CAUTION' | 'INCOMPLETE' | 'NO-GO';
export type MapTimeResult = 'shown' | 'height-unavailable' | 'unavailable';
export type ForecastInterval = 1 | 3;

export interface UavLimits {
    profileName: string;
    maxWindKt: number;
    maxGustKt: number;
    /** Maximum precipitation expressed as a three-hour equivalent. */
    maxPrecipMm: number;
    minTempC: number;
    maxTempC: number;
    maxCape: number;
    maxKp: number;
    maxLowCloudCoverPercent?: number;
    cautionMarginPercent: number;
}

export interface UavProfile extends UavLimits {
    id: string;
    example?: boolean;
}

export interface UavProfileState {
    profiles: UavProfile[];
    selectedProfileId: string;
}

export type WindDisplayUnit = 'kt' | 'mph' | 'km/h' | 'm/s';
export type TempDisplayUnit = 'C' | 'F';
export type PrecipDisplayUnit = 'mm' | 'in';

export interface DisplayUnits {
    wind: WindDisplayUnit;
    temperature: TempDisplayUnit;
    precipitation: PrecipDisplayUnit;
}

export interface ForecastPoint {
    timestamp: number;
    intervalHours?: number;
    windKt?: number;
    windDirectionDeg?: number;
    gustKt?: number;
    precipMm?: number;
    convPrecipMm?: number;
    tempC?: number;
    cape?: number;
    lowCloudCoverPercent?: number;
}

export interface ForecastResult {
    modelLabel: string;
    timeZone: string;
    steps: ForecastPoint[];
}

export interface KpPoint {
    timestamp: number;
    kp: number;
    source: 'observed' | 'estimated' | 'predicted';
}

export interface KpResult {
    status: 'available' | 'unavailable';
    label: string;
    points: KpPoint[];
    error?: string;
}

export interface EvaluatedForecastPoint extends ForecastPoint {
    kp?: KpPoint;
    status: SuitabilityStatus;
    reasons: string[];
    missingChecks: string[];
}

export interface ForecastDay {
    key: string;
    label: string;
    steps: EvaluatedForecastPoint[];
    daylight: Daylight;
}
