<div class="plugin__mobile-header">
    {title}
</div>
<section class="plugin__content">
    <button
        type="button"
        class="plugin__title plugin__title--chevron-back"
        aria-label="Back to Windy menu"
        on:click={() => bcast.emit('rqstOpen', 'menu')}
    >
        {title}
    </button>

    <App {selectedLocation} {placeName} {choosingLocation} {toggleLocationPicker} {showOnMap} />
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { map, markers } from '@windy/map';
    import { setUrl } from '@windy/location';
    import { get as getPlaceName } from '@windy/reverseName';
    import { isMobile } from '@windy/rootScope';
    import { singleclick } from '@windy/singleclick';
    import store from '@windy/store';
    import { onDestroy, onMount } from 'svelte';

    import App from './App.svelte';
    import config from './pluginConfig';
    import { pointFromRoute } from './lib/site';

    import type { LatLon } from '@windy/interfaces';
    import type { ForecastModel } from './lib/forecast';
    import type { MapTimeResult } from './lib/types';

    const { name, title } = config;

    let marker: L.Marker | null = null;
    let selectedLocation: LatLon | null = null;
    let placeName = '';
    let choosingLocation = false;

    const showMap = (show: boolean) => {
        if (!isMobile) return;
        // Windy's BottomSlide accepts the installed plugin name. Its types list internal names only.
        bcast.emit('rqstHalfOpen', name as Parameters<typeof bcast.emit<'rqstHalfOpen'>>[1], show, true);
    };

    const toggleLocationPicker = () => {
        choosingLocation = !choosingLocation;
        showMap(choosingLocation);
    };

    const updatePlaceName = async (point: LatLon) => {
        try {
            const result = await getPlaceName(point);
            if (point === selectedLocation && result.nameValid) placeName = result.name;
        } catch {
            // Keep the coordinates visible while reverse geocoding is unavailable.
        }
    };

    const hideMarker = () => {
        if (marker) {
            marker.remove();
            marker = null;
        }
    };

    const setLocation = ({ lat, lon }: LatLon) => {
        if (choosingLocation) toggleLocationPicker();
        if (selectedLocation?.lat === lat && selectedLocation.lon === lon) return;

        selectedLocation = { lat, lon };
        placeName = '';
        void updatePlaceName(selectedLocation);
        setUrl(name, { lat, lon });

        hideMarker();
        const pointMarker = new L.Marker({ lat, lng: lon }, { icon: markers.pulsatingIcon, draggable: true }).addTo(
            map,
        );
        marker = pointMarker;
        pointMarker.on('dragend', () => {
            const { lat: markerLat, lng } = pointMarker.getLatLng();
            setLocation({ lat: markerLat, lon: lng });
        });
    };

    const revealPoint = ({ lat, lon }: LatLon) => {
        if (!map.getBounds().contains([lat, lon])) map.panTo([lat, lon]);
    };

    const showOnMap = async (timestamp: number, model: ForecastModel, atHeight: boolean): Promise<MapTimeResult> => {
        const point = selectedLocation;
        if (!point) return 'unavailable';

        if (store.get('product') !== model || (atHeight && store.get('overlay') !== 'wind')) {
            await store.set('overlay', 'wind');
            if (point !== selectedLocation) return 'unavailable';
            if (store.get('product') !== model) await store.set('product', model);
        }

        const calendar = store.get('calendar');
        if (point !== selectedLocation || store.get('product') !== model ||
            !calendar || timestamp < calendar.start || timestamp > calendar.end) return 'unavailable';

        if (atHeight) {
            if (!store.get('availLevels').includes('100m')) return 'height-unavailable';
            store.set('level', '100m');
            if (store.get('level') !== '100m') return 'height-unavailable';
        }

        store.set('timestamp', timestamp);
        if (store.get('timestamp') !== timestamp) return 'unavailable';

        revealPoint(point);
        showMap(true);
        return 'shown';
    };

    export const onopen = (location?: { lat?: unknown; lon?: unknown }) => {
        const point = pointFromRoute(location);
        if (point) {
            revealPoint(point);
            setLocation(point);
            return;
        }

        const center = map.getCenter();
        setLocation({ lat: center.lat, lon: center.lng });
    };

    onMount(() => {
        singleclick.on(name, setLocation);
    });

    onDestroy(() => {
        selectedLocation = null;
        singleclick.off(name, setLocation);
        hideMarker();
    });
</script>

<style>
    .plugin__content {
        background: #252a30;
        color: #f5f6f7;
    }

    button.plugin__title {
        appearance: none;
        background: transparent;
        border: 0;
        color: inherit;
        cursor: pointer;
    }

    button.plugin__title:focus-visible {
        outline: 2px solid #83c2ff;
        outline-offset: 2px;
    }
</style>
