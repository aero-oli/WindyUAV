<div class="plugin__mobile-header">
    {title}
</div>
<section class="plugin__content">
    <div
        class="plugin__title plugin__title--chevron-back"
        on:click={() => bcast.emit('rqstOpen', 'menu')}
    >
        {title}
    </div>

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

    const hideMarker = () => {
        if (marker) {
            marker.remove();
            marker = null;
        }
    };

    const setLocation = ({ lat, lon }: LatLon) => {
        selectedLocation = { lat, lon };
        setUrl(name, { lat, lon });

        hideMarker();
        marker = new L.Marker({ lat, lng: lon }, { icon: markers.pulsatingIcon, draggable: true }).addTo(
            map,
        );
        marker.on('dragend', event => {
            const { lat: markerLat, lng } = event.target.getLatLng();
            setLocation({ lat: markerLat, lon: lng });
        });
    };

    export const onopen = (location?: LatLon) => {
        if (isValidLatLonObj(location)) {
            setLocation(location);
            return;
        }

        getGPSlocation()
            .then(loc => {
                const zoom = Math.max(8, map.getZoom());
                map.setView([loc.lat, loc.lon], zoom, { animate: true });
                setLocation(loc);
            })
            .catch(() => {
                const center = map.getCenter();
                setLocation({ lat: center.lat, lon: center.lng });
            });
    };

    onMount(() => {
        singleclick.on(name, setLocation);
    });

    onDestroy(() => {
        singleclick.off(name, setLocation);
        hideMarker();
    });
</script>
