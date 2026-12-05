import { describe, expect, it } from 'vitest';

import { daylightFor, isDaylight } from './daylight';

describe('site daylight', () => {
    it('calculates local rise and set for the forecast site', () => {
        const point = { lat: 52.48, lon: -1.89 };
        const daylight = daylightFor(Date.UTC(2026, 11, 5, 15), point, 'Europe/London');
        // Compare with Windy's celestial data for this location and date.
        expect(Math.abs((daylight.sunrise ?? 0) - Date.parse('2026-12-05T08:00:53Z'))).toBeLessThan(120_000);
        expect(Math.abs((daylight.sunset ?? 0) - Date.parse('2026-12-05T15:55:41Z'))).toBeLessThan(120_000);
        expect(isDaylight(Date.UTC(2026, 11, 5, 12), daylight)).toBe(true);
        expect(isDaylight(Date.UTC(2026, 11, 5, 18), daylight)).toBe(false);
    });

    it('uses the civil date east of the date line', () => {
        const day = daylightFor(Date.UTC(2026, 11, 5, 12), { lat: 1.87, lon: -157.43 }, 'Pacific/Kiritimati');
        const localDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati', dateStyle: 'short' });
        expect(localDate.format(day.sunrise)).toBe(localDate.format(Date.UTC(2026, 11, 6)));
        expect(localDate.format(day.sunset)).toBe(localDate.format(Date.UTC(2026, 11, 6)));
    });

    it('handles polar day and polar night without inventing rise or set times', () => {
        const point = { lat: 69.65, lon: 18.95 };
        const summer = Date.UTC(2026, 5, 21, 12);
        const winter = Date.UTC(2026, 11, 21, 12);
        const summerLight = daylightFor(summer, point, 'Europe/Oslo');
        const winterLight = daylightFor(winter, point, 'Europe/Oslo');
        expect(summerLight).toMatchObject({ polarDay: true, sunrise: undefined, sunset: undefined });
        expect(winterLight).toMatchObject({ polarNight: true, sunrise: undefined, sunset: undefined });
        expect(isDaylight(summer, summerLight)).toBe(true);
        expect(isDaylight(winter, winterLight)).toBe(false);
    });
});
