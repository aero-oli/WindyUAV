import { getTimes } from 'suncalc';

import type { LatLon } from '@windy/interfaces';

export interface Daylight {
    sunrise?: number;
    sunset?: number;
    polarDay?: boolean;
    polarNight?: boolean;
}

export const daylightFor = (timestamp: number, { lat, lon }: LatLon, timeZone: string): Daylight => {
    const date = new Date(timestamp);
    const zone = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'longOffset' })
        .formatToParts(date).find(part => part.type === 'timeZoneName')?.value;
    const offset = zone?.match(/^GMT([+-])(\d{2}):(\d{2})$/);
    const minutes = offset ? (offset[1] === '-' ? -1 : 1) * (Number(offset[2]) * 60 + Number(offset[3])) : 0;
    const times = getTimes(date, lat, lon, 0, minutes);
    return {
        sunrise: times.sunrise?.getTime(),
        sunset: times.sunset?.getTime(),
        polarDay: times.alwaysUp,
        polarNight: times.alwaysDown,
    };
};

export const isDaylight = (timestamp: number, daylight: Daylight | undefined): boolean => {
    if (!daylight || daylight.polarNight) return false;
    if (daylight.polarDay) return true;
    const { sunrise, sunset } = daylight;
    if (sunrise === undefined && sunset === undefined) return false;
    if (sunrise !== undefined && sunset !== undefined && sunset < sunrise) {
        return timestamp < sunset || timestamp >= sunrise;
    }
    return (sunrise === undefined || timestamp >= sunrise) && (sunset === undefined || timestamp < sunset);
};
