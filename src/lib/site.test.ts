import { describe, expect, it } from 'vitest';

import { pointFromRoute, siteLink } from './site';

describe('Windy site links', () => {
    it('round-trips a precise pin through the installed plugin route', () => {
        const point = { lat: 52.48621378, lon: -1.89041267 };
        const url = new URL(siteLink(point));
        expect(url.origin).toBe('https://www.windy.com');
        expect(url.pathname).toBe('/plugin/uav-forecast/52.48621378/-1.89041267');
        const [, , , lat, lon] = url.pathname.split('/');
        expect(pointFromRoute({ lat, lon })).toEqual(point);
        expect(pointFromRoute({ lat: '0', lon: '0' })).toEqual({ lat: 0, lon: 0 });
    });

    it('supports wrapped world copies and rejects invalid route coordinates', () => {
        expect(siteLink({ lat: 0, lon: 181 })).toContain('/0/-179');
        expect(pointFromRoute({ lat: ' ', lon: '0' })).toBeUndefined();
        expect(pointFromRoute({ lat: '91', lon: '0' })).toBeUndefined();
    });
});
