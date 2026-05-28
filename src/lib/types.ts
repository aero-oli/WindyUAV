export type SuitabilityStatus = 'GO' | 'CAUTION' | 'NO-GO';

export interface UavLimits {
    profileName: string;
    maxWindKt: number;
    maxGustKt: number;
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
    windKt?: number;
    gustKt?: number;
    precipMm?: number;
    convPrecipMm?: number;
    precipType?: string;
    tempC?: number;
    cape?: number;
    lowCloudCoverPercent?: number;
    midCloudCoverPercent?: number;
    highCloudCoverPercent?: number;
    relativeHumidityPercent?: number;
    pressureHpa?: number;
}

export interface ForecastResult {
    model: string;
    modelLabel: string;
    source: string;
    steps: ForecastPoint[];
    rawKeys: string[];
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
}

export interface ForecastDay {
    key: string;
    label: string;
    status: SuitabilityStatus;
    steps: EvaluatedForecastPoint[];
}
