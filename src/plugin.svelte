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

    <App bind:selectedLocation />
</section>

<script lang="ts">
    import bcast from '@windy/broadcast';
    import { getGPSlocation } from '@windy/geolocation';
    import { map, markers } from '@windy/map';
    import { setUrl } from '@windy/location';
    import { singleclick } from '@windy/singleclick';
    import { isValidLatLonObj } from '@windy/utils';
    import { onDestroy, onMount } from 'svelte';

    import App from './App.svelte';
    import config from './pluginConfig';

    import type { LatLon } from '@windy/interfaces';

    const { name, title } = config;

    let marker: L.Marker | null = null;
    let selectedLocation: LatLon | null = null;
    let locationRequest = 0;

    const hideMarker = () => {
        if (marker) {
            marker.remove();
            marker = null;
        }
    };

    const setLocation = ({ lat, lon }: LatLon) => {
        locationRequest++;
        selectedLocation = { lat, lon };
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

    export const onopen = (location?: LatLon) => {
        if (isValidLatLonObj(location)) {
            setLocation(location);
            return;
        }

        const request = ++locationRequest;
        getGPSlocation()
            .then(loc => {
                if (request !== locationRequest) return;
                const zoom = Math.max(8, map.getZoom());
                map.setView([loc.lat, loc.lon], zoom, { animate: true });
                setLocation(loc);
            })
            .catch(() => {
                if (request !== locationRequest) return;
                const center = map.getCenter();
                setLocation({ lat: center.lat, lon: center.lng });
            });
    };

    onMount(() => {
        singleclick.on(name, setLocation);
    });

    onDestroy(() => {
        locationRequest++;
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
