<div class="forecast-panel">
    <header class="context">
        <div aria-live="polite">
            {#if selectedLocation && placeName}
                <strong class="place-name">{placeName}</strong>
                <span class="muted coordinates">{formatCoordinates(selectedLocation)}</span>
            {:else}
                <span class="muted">Map point</span>
                <strong class="coordinates">{selectedLocation ? formatCoordinates(selectedLocation) : 'No point selected'}</strong>
            {/if}
        </div>
        <div class="site-actions">
            <button type="button" class="secondary" aria-expanded={choosingLocation} on:click={toggleLocationPicker}>
                {choosingLocation ? 'Cancel location change' : 'Change location'}
            </button>
            {#if selectedLocation && !choosingLocation}
                <button type="button" class="secondary" on:click={copySiteLink}>Copy site link</button>
            {/if}
        </div>
        {#if choosingLocation}<p class="muted context-note" role="status">Choose a point on the map.</p>{/if}
        {#if linkMessage}<p class="muted context-note" role="status">{linkMessage}</p>{/if}
        {#if manualSiteLink}
            <input class="context-note" aria-label="Site link" readonly value={manualSiteLink} bind:this={siteLinkInput} />
        {/if}
        <div class="profile-controls">
            <label class="profile-picker">
                Drone profile
                <select aria-label="Drone profile" value={selectedProfileId} disabled={settingsOpen} on:change={selectProfile}>
                    {#each profiles as profile (profile.id)}
                        <option value={profile.id}>{isExampleProfile(profile) ? 'Example profile' : profile.profileName}</option>
                    {/each}
                </select>
            </label>
            <button type="button" class="secondary" bind:this={settingsButton} aria-expanded={settingsOpen} on:click={toggleSettings}>
                {settingsOpen ? 'Close settings' : 'Edit aircraft limits'}
            </button>
        </div>
        {#if isExampleProfile(activeProfile) && !settingsOpen}
            <p class="muted context-note">Review the example limits for your aircraft.</p>
        {/if}
    </header>

    {#if settingsOpen}
        <form class="settings" novalidate on:submit|preventDefault={saveSettings}>
            <div class="settings-heading">
                <h2>{creatingProfile ? 'New profile' : 'Aircraft limits'}</h2>
                {#if !creatingProfile}
                    <button type="button" class="secondary" on:click={startNewProfile}>New profile</button>
                {/if}
            </div>
            {#if isExampleProfile(editingProfile)}
                <p class="muted">Review these example limits against your aircraft’s limits before confirming.</p>
            {/if}

            <label>
                Profile name
                <input required bind:value={inputs.name} />
            </label>

            <div class="fields">
                <label>Max wind ({displayUnits.wind}) <input type="number" min="0" step="any" required bind:value={inputs.wind} /></label>
                <label>Max gust ({displayUnits.wind}) <input type="number" min="0" step="any" required bind:value={inputs.gust} /></label>
                <label>Max precip. ({displayUnits.precipitation} / {precipitationLimitHours} h) <input type="number" min="0" step="any" required bind:value={inputs.precipitation} /></label>
                <label>Caution margin (%) <input type="number" min="0" max="100" step="any" required bind:value={inputs.margin} /></label>
                <label>Min temp. (°{displayUnits.temperature}) <input type="number" step="any" required bind:value={inputs.minTemperature} /></label>
                <label>Max temp. (°{displayUnits.temperature}) <input type="number" step="any" required bind:value={inputs.maxTemperature} /></label>
            </div>
            <p class="muted">Rain is compared by average rate. Set the precipitation limit to 0 for dry conditions only.</p>

            <details class="advanced">
                <summary>Additional checks</summary>
                <p class="muted">Kp is advisory. CAPE is checked when available. A low-cloud limit requires low-cloud data.</p>
                <div class="fields">
                    <label>Max CAPE (J/kg) <input type="number" min="0" step="any" required bind:value={inputs.cape} /></label>
                    <label>Kp advisory threshold <input type="number" min="0" max="9" step="any" required bind:value={inputs.kp} /></label>
                    <label>Max low cloud (%) <input type="number" min="0" max="100" step="any" placeholder="Optional" bind:value={inputs.lowCloud} /></label>
                </div>
            </details>

            <h3>Display units</h3>
            <p class="muted">Unit changes apply when saved.</p>
            <div class="fields units">
                <label>
                    Wind
                    <select aria-label="Wind units" bind:value={draftUnits.wind}>
                        <option value="kt">kt</option>
                        <option value="mph">mph</option>
                        <option value="km/h">km/h</option>
                        <option value="m/s">m/s</option>
                    </select>
                </label>
                <label>
                    Temperature
                    <select aria-label="Temperature units" bind:value={draftUnits.temperature}>
                        <option value="C">°C</option>
                        <option value="F">°F</option>
                    </select>
                </label>
                <label>
                    Precipitation
                    <select aria-label="Precipitation units" bind:value={draftUnits.precipitation}>
                        <option value="mm">mm</option>
                        <option value="in">in</option>
                    </select>
                </label>
            </div>

            {#if settingsError}<p class="error" role="alert">{settingsError}</p>{/if}
            {#if confirmingDelete}
                <p>Delete <strong>{editingProfile.profileName}</strong> from this device?</p>
                <div class="actions">
                    <button type="button" class="danger" on:click={deleteSelectedProfile}>Confirm deletion</button>
                    <button type="button" class="secondary" bind:this={keepProfileButton} on:click={() => setDeleteConfirmation(false)}>Keep profile</button>
                </div>
            {:else}
                <div class="actions">
                    <button type="submit" class="primary">{isExampleProfile(editingProfile) ? 'Confirm aircraft limits' : 'Save settings'}</button>
                    <button type="button" class="secondary" on:click={toggleSettings}>Cancel</button>
                    {#if !creatingProfile}
                        <button type="button" class="danger" bind:this={deleteProfileButton} on:click={() => setDeleteConfirmation(true)}>Delete profile</button>
                    {/if}
                </div>
            {/if}
            {#if deletionMessage}<p role="status">{deletionMessage}</p>{/if}

            <h3>Transfer saved profiles</h3>
            <div class="actions">
                <button type="button" class="secondary" on:click={downloadProfiles}>Export profiles</button>
                <button type="button" class="secondary" on:click={() => importFile.click()}>Import profiles</button>
                <input type="file" accept=".json,application/json" bind:this={importFile} on:change={readProfileFile} hidden />
            </div>
            {#if transferError}<p class="error" role="alert">{transferError}</p>{/if}
            {#if transferMessage}<p role="status">{transferMessage}</p>{/if}
        </form>
    {:else}
        {#if settingsError}<p class="error" role="alert">{settingsError}</p>{/if}

        <div class="interval-picker" role="radiogroup" aria-label="Forecast interval">
            <span aria-hidden="true">Forecast interval</span>
            {#each forecastIntervals as interval}
                <label>
                    <input type="radio" name="windyuav-forecast-interval" value={interval} checked={forecastInterval === interval}
                        on:change={() => selectForecastInterval(interval)} />
                    <span>{interval} h</span>
                </label>
            {/each}
        </div>

        <div aria-live="polite" class="forecast-state">
            {#if !selectedLocation}
                <p>Pick a point on the Windy map to see its forecast.</p>
            {:else if loading}
                <p>Loading forecast…</p>
            {:else if error}
                <p class="error">{error}</p>
                <p class="muted">Try another weather model in Windy, then reopen WindyUAV.</p>
                <button type="button" class="secondary" on:click={retryForecast}>Retry forecast</button>
            {:else if forecast && selectedDay}
                <div class="forecast-summary">
                    <div class="window-heading">
                        <h2>Next within core limits</h2>
                        <label class="daylight-filter"><input type="checkbox" bind:checked={daylightOnly} /> Daylight only</label>
                    </div>
                    {#if nextWindow}
                        <button type="button" class="secondary next-time" on:click={() => showForecastTime(nextWindow.start)}>
                            {formatWindow(nextWindow.start, nextWindow.end, forecast.timeZone)}
                        </button>
                        <p class="muted">
                            {nextWindow.start === nextWindow.end
                                ? 'Single forecast time within limits'
                                : `Forecast samples ${nextWindow.intervals.size === 1 ? [...nextWindow.intervals][0] : '1–3'} h apart`}
                        </p>
                        {#if nextWindow.ending}<p class="muted">{describeWindowEnd(nextWindow.ending, nextWindow.end, forecast.timeZone)}</p>{/if}
                    {:else}
                        <p>{daylightOnly ? 'No upcoming daylight forecast times within core limits.' : 'No upcoming forecast times within core limits.'}</p>
                    {/if}
                    <p>Weather model <strong>{forecast.modelLabel}</strong></p>
                    <p class="muted">{forecast.timeZone.replaceAll('_', ' ')} · Weather only</p>
                    {#if intervalNotice}<p class="muted">{intervalNotice}</p>{/if}
                    <p class="muted">
                        {#if selectedDay.steps.some(step => step.cape === undefined)}CAPE unavailable · {/if}
                        {kpCoverage(selectedDay.steps, kpLoading)}
                    </p>
                </div>
            {/if}
        </div>

        {#if forecast && selectedDay}
            <label class="day-picker">
                Forecast day
                <select aria-label="Forecast day" value={selectedDay.key} on:change={selectDay}>
                    {#each days as day (day.key)}
                        <option value={day.key}>{day.label}</option>
                    {/each}
                </select>
            </label>
            <p class="muted">{formatDaylight(selectedDay.daylight, forecast.timeZone)}</p>

            <div class="steps" aria-label="Forecast times" bind:this={stepsList}>
                {#each selectedDay.steps as step (step.timestamp)}
                    <details class="step" data-timestamp={step.timestamp}>
                        <summary class="step-summary">
                            <time datetime={new Date(step.timestamp).toISOString()}>
                                {formatTime(step.timestamp, forecast.timeZone)}
                            </time>
                            <span class="step-copy">
                                <strong class:go={step.status === 'GO'} class:caution={step.status === 'CAUTION'} class:incomplete={step.status === 'INCOMPLETE'} class:no-go={step.status === 'NO-GO'}>{statusLabels[step.status]}</strong>
                                {#if step.status !== 'INCOMPLETE'}
                                    <span class="muted">{step.reasons[0] ?? ('Wind ' + formatWind(step.windKt, step.windDirectionDeg) + ' · Gust ' + formatWind(step.gustKt))}</span>
                                {/if}
                                {#if step.missingChecks.length}
                                    <span class="muted">Missing forecast data for {step.missingChecks.join(', ')}</span>
                                {/if}
                            </span>
                        </summary>
                        <dl>
                            <div><dt>Wind</dt><dd>{formatWind(step.windKt, step.windDirectionDeg)}</dd></div>
                            <div><dt>Gust</dt><dd>{formatWind(step.gustKt)}</dd></div>
                            <div><dt>Precipitation{step.intervalHours ? ' / ' + step.intervalHours + ' h' : ''}</dt><dd>{formatPrecipitation(step.precipMm)}</dd></div>
                            <div><dt>Temperature</dt><dd>{formatTemperature(step.tempC)}</dd></div>
                            <div><dt>CAPE</dt><dd>{formatValue(step.cape, 'J/kg')}</dd></div>
                            <div>
                                <dt>Kp advisory</dt>
                                <dd>
                                    {step.kp ? formatValue(step.kp.kp) + ' (' + step.kp.source + ')' : 'Unavailable'}
                                    {#if step.kp && step.kp.kp > activeProfile.maxKp}
                                        <span class="caution">· Above {activeProfile.maxKp}</span>
                                    {/if}
                                </dd>
                            </div>
                            {#if activeProfile.maxLowCloudCoverPercent !== undefined}
                                <div><dt>Low cloud cover</dt><dd>{formatValue(step.lowCloudCoverPercent, '%')}</dd></div>
                            {/if}
                        </dl>
                        {#if step.reasons.length > 1}
                            <ul>
                                {#each step.reasons.slice(1) as reason}<li>{reason}</li>{/each}
                            </ul>
                        {/if}
                        <div class="map-actions">
                            <button type="button" class="secondary" disabled={showingMapTime !== undefined} on:click={() => showMapTime(step.timestamp)}>
                                Show on map
                            </button>
                            <button type="button" class="secondary" disabled={showingMapTime !== undefined} on:click={() => showMapTime(step.timestamp, true)}>
                                Wind at 100 m
                            </button>
                            <span class="muted">Height above model terrain</span>
                        </div>
                        {#if mapTimeFeedback?.timestamp === step.timestamp}
                            <p class="muted map-time-feedback" role="status">{mapTimeFeedback.message}</p>
                        {/if}
                    </details>
                {/each}
            </div>
            <p class="muted footnote">Surface forecast. Wind at flight height may differ.</p>
        {/if}
    {/if}
</div>

<script lang="ts">
    import store from '@windy/store';
    import { onMount, tick } from 'svelte';

    import { daylightFor } from './lib/daylight';
    import { fetchForecast, readWindyForecastInterval, selectForecastModel } from './lib/forecast';
    import { fetchKpForecast } from './lib/kp';
    import { inputsToProfile, profileToInputs } from './lib/profile';
    import { evaluateForecast, findNextForecastWindow, precipitationLimitHours } from './lib/scoring';
    import { siteLink } from './lib/site';
    import {
        createProfile, deleteProfile, exportProfiles, importProfiles, isExampleProfile, loadDisplayUnits, loadForecastInterval,
        loadProfileState, saveDisplayUnits, saveForecastInterval, saveProfileState,
    } from './lib/storage';
    import { celsiusToFahrenheit, knotsToDisplay, millimetersToInches, roundValue } from './lib/units';

    import type { LatLon } from '@windy/interfaces';
    import type { Daylight } from './lib/daylight';
    import type { ForecastModel } from './lib/forecast';
    import type { ForecastWindowEnd } from './lib/scoring';
    import type { DisplayUnits, EvaluatedForecastPoint, ForecastDay, ForecastInterval, ForecastResult, KpPoint, MapTimeResult, SuitabilityStatus } from './lib/types';

    export let selectedLocation: LatLon | null = null;
    export let placeName: string;
    export let choosingLocation: boolean;
    export let toggleLocationPicker: () => void;
    export let showOnMap: (timestamp: number, model: ForecastModel, atHeight: boolean) => Promise<MapTimeResult>;

    const statusLabels: Record<SuitabilityStatus, string> = {
        GO: 'Within core limits',
        CAUTION: 'Caution',
        INCOMPLETE: 'Incomplete',
        'NO-GO': 'Over limit',
    };
    const compassPoints = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const forecastIntervals: readonly ForecastInterval[] = [1, 3];

    let { profiles, selectedProfileId } = loadProfileState();
    let activeProfile = profiles.find(profile => profile.id === selectedProfileId) ?? profiles[0];
    let displayUnits = loadDisplayUnits();
    let settingsOpen = false;
    let creatingProfile = false;
    let editingProfile = activeProfile;
    let inputs = profileToInputs(editingProfile, displayUnits);
    let draftUnits: DisplayUnits = { ...displayUnits };
    let settingsError = '';
    let confirmingDelete = false;
    let deletionMessage = '';
    let deleteProfileButton: HTMLButtonElement;
    let keepProfileButton: HTMLButtonElement;
    let transferError = '';
    let transferMessage = '';
    let importFile: HTMLInputElement;

    let model = selectForecastModel(store.get('product'), selectForecastModel(store.get('preferredProduct')));
    // The installed Windy declarations predate detailDefault1h.
    let forecastInterval = loadForecastInterval(readWindyForecastInterval(key => store.get(key as Parameters<typeof store.get>[0])));
    let forecast: ForecastResult | null = null;
    let kpPoints: KpPoint[] = [];
    let kpLoading = true;
    let loading = false;
    let error = '';
    let requestId = 0;
    let now = Date.now();
    let selectedDayKey = '';
    let daylightOnly = false;
    let linkMessage = '';
    let manualSiteLink = '';
    let siteLinkInput: HTMLInputElement;
    let stepsList: HTMLDivElement;
    let showingMapTime: number | undefined;
    let mapTimeFeedback: { timestamp: number; message: string } | undefined;

    $: activeProfile = profiles.find(profile => profile.id === selectedProfileId) ?? profiles[0];
    $: evaluatedSteps = forecast ? evaluateForecast(forecast.steps, activeProfile, kpPoints, displayUnits) : [];
    $: days = forecast && selectedLocation ? groupDays(evaluatedSteps, forecast.timeZone, selectedLocation) : [];
    $: daylightByTime = new Map(days.flatMap(day => day.steps.map(step => [step.timestamp, day.daylight] as const)));
    $: nextWindow = findNextForecastWindow(evaluatedSteps.filter(step => step.timestamp >= now), daylightOnly ? daylightByTime : undefined);
    $: selectedDay = days.find(day => day.key === selectedDayKey) ?? days[0];
    $: intervalNotice = selectedDay ? describeForecastInterval(selectedDay.steps, forecastInterval) : '';
    $: if (selectedLocation) void loadForecast(selectedLocation, model, forecastInterval);
    $: if (selectedLocation) {
        mapTimeFeedback = undefined;
        linkMessage = '';
        manualSiteLink = '';
    }

    const updateModel = (product: unknown) => {
        model = selectForecastModel(product, model);
    };

    onMount(() => {
        store.on('product', updateModel);
        const clock = setInterval(() => { now = Date.now(); }, 60_000);
        let mounted = true;
        void fetchKpForecast().then(result => {
            if (mounted) {
                kpPoints = result.points;
                kpLoading = false;
            }
        });
        return () => {
            clearInterval(clock);
            mounted = false;
            requestId++;
            store.off('product', updateModel);
        };
    });

    const selectForecastInterval = (interval: ForecastInterval) => {
        forecastInterval = interval;
        saveForecastInterval(interval);
    };

    const loadForecast = async (location: LatLon, product: ForecastModel, interval: ForecastInterval, useCache = true) => {
        const id = ++requestId;
        const modelLabel = product?.toUpperCase() || 'Windy default';
        forecast = null;
        loading = true;
        error = '';

        try {
            const result = await fetchForecast(location, product, interval, useCache);
            if (id !== requestId) return;

            const steps = result.steps.filter(step => step.timestamp >= Date.now());
            if (steps.length === 0) {
                error = `Windy returned no upcoming forecast times for ${result.modelLabel}.`;
                return;
            }

            forecast = { ...result, steps };
        } catch (cause) {
            if (id === requestId) {
                const status = cause && typeof cause === 'object' && 'status' in cause ? cause.status : undefined;
                const code = typeof status === 'number' && status >= 100 && status <= 599 ? `, HTTP ${status}` : '';
                error = `Windy forecast unavailable for this point (${modelLabel}${code}).`;
            }
        } finally {
            if (id === requestId) loading = false;
        }
    };

    const retryForecast = () => {
        if (selectedLocation) void loadForecast(selectedLocation, model, forecastInterval, false);
    };

    const selectDay = (event: Event) => {
        selectedDayKey = (event.currentTarget as HTMLSelectElement).value;
    };

    const showForecastTime = async (timestamp: number) => {
        const day = days.find(day => day.steps.some(step => step.timestamp === timestamp));
        if (!day) return;

        selectedDayKey = day.key;
        await tick();
        const details = stepsList?.querySelector<HTMLDetailsElement>(`[data-timestamp="${timestamp}"]`);
        if (details) {
            details.open = true;
            details.querySelector('summary')?.focus();
        }
    };

    const copySiteLink = async () => {
        const point = selectedLocation;
        if (!point) return;

        const url = siteLink(point);
        try {
            await navigator.clipboard.writeText(url);
            if (point === selectedLocation) {
                manualSiteLink = '';
                linkMessage = 'Site link copied.';
            }
        } catch {
            if (point !== selectedLocation) return;
            manualSiteLink = url;
            linkMessage = 'Copy the site link from the field below.';
            await tick();
            siteLinkInput?.focus();
            siteLinkInput?.select();
        }
    };

    const showMapTime = async (timestamp: number, atHeight = false) => {
        const point = selectedLocation;
        showingMapTime = timestamp;
        mapTimeFeedback = undefined;
        const result = await showOnMap(timestamp, model, atHeight).catch(() => 'unavailable');
        showingMapTime = undefined;
        if (point !== selectedLocation) return;

        let message = 'Windy couldn’t show this time on the map.';
        if (result === 'shown') message = atHeight ? 'Windy map shows wind at 100 m above model terrain.' : 'Windy map time updated.';
        if (result === 'height-unavailable') message = 'Wind at 100 m is unavailable for this model.';
        mapTimeFeedback = { timestamp, message };
    };

    const selectProfile = (event: Event) => {
        const select = event.currentTarget as HTMLSelectElement;
        try {
            saveProfileState({ profiles, selectedProfileId: select.value });
            selectedProfileId = select.value;
            settingsError = '';
        } catch {
            select.value = selectedProfileId;
            settingsError = 'Could not switch profiles because browser storage is unavailable.';
        }
    };

    let settingsButton: HTMLButtonElement;

    const toggleSettings = async () => {
        settingsError = '';
        confirmingDelete = false;
        deletionMessage = '';
        transferError = '';
        transferMessage = '';
        settingsOpen = !settingsOpen;
        if (settingsOpen) {
            creatingProfile = false;
            editingProfile = activeProfile;
            inputs = profileToInputs(editingProfile, displayUnits);
            draftUnits = { ...displayUnits };
        } else {
            await tick();
            settingsButton.focus();
        }
    };

    const downloadProfiles = () => {
        const url = URL.createObjectURL(new Blob([exportProfiles(profiles)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'windyuav-profiles.json';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const readProfileFile = async (event: Event) => {
        const input = event.currentTarget as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;

        transferError = '';
        transferMessage = '';
        try {
            const result = importProfiles(await file.text(), profiles);
            profiles = result.profiles;
            const added = result.added === 1 ? '1 profile' : `${result.added} profiles`;
            transferMessage = `Imported ${added}.`;
            if (result.skipped > 0) {
                const skipped = result.skipped === 1 ? '1 duplicate' : `${result.skipped} duplicates`;
                transferMessage += ` Skipped ${skipped}.`;
            }
        } catch (err) {
            transferError = err instanceof Error ? err.message : 'Could not import the selected file.';
        }
    };

    const startNewProfile = () => {
        editingProfile = createProfile('UAV profile ' + (profiles.length + 1));
        inputs = profileToInputs(editingProfile, displayUnits);
        creatingProfile = true;
        confirmingDelete = false;
        deletionMessage = '';
        settingsError = '';
    };

    const setDeleteConfirmation = async (open: boolean) => {
        confirmingDelete = open;
        deletionMessage = '';
        await tick();
        (open ? keepProfileButton : deleteProfileButton)?.focus();
    };

    const deleteSelectedProfile = async () => {
        const name = editingProfile.profileName;
        try {
            const state = deleteProfile(editingProfile.id, profiles);
            profiles = state.profiles;
            selectedProfileId = state.selectedProfileId;
            editingProfile = profiles[0];
            inputs = profileToInputs(editingProfile, displayUnits);
            confirmingDelete = false;
            settingsError = '';
            deletionMessage = `Deleted ${name}.`;
            await tick();
            settingsButton.focus();
        } catch {
            settingsError = 'Could not delete the profile. Check browser storage and try again.';
        }
    };

    const saveSettings = async () => {
        if (confirmingDelete) return;

        let profile;
        try {
            profile = inputsToProfile(inputs, editingProfile, displayUnits);
            if (isExampleProfile(editingProfile) || editingProfile.example === false) profile.example = false;
        } catch (err) {
            settingsError = err instanceof Error ? err.message : 'Check the profile limits.';
            return;
        }

        const updatedProfiles = creatingProfile
            ? [...profiles, profile]
            : profiles.map(item => item.id === profile.id ? profile : item);

        try {
            saveProfileState({ profiles: updatedProfiles, selectedProfileId: profile.id });
            profiles = updatedProfiles;
            selectedProfileId = profile.id;
            creatingProfile = false;
            editingProfile = profile;
            saveDisplayUnits(draftUnits);
            displayUnits = { ...draftUnits };
        } catch {
            settingsError = 'Could not save all settings. Check browser storage and try again.';
            return;
        }

        await toggleSettings();
    };

    function formatCoordinates(point: LatLon): string {
        return point.lat.toFixed(4) + ', ' + point.lon.toFixed(4);
    }

    function formatDay(timestamp: number, timeZone: string): string {
        return new Intl.DateTimeFormat(undefined, { timeZone, weekday: 'short', month: 'short', day: 'numeric' })
            .format(timestamp);
    }

    function formatTime(timestamp: number, timeZone: string): string {
        return new Intl.DateTimeFormat(undefined, { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
            .format(timestamp);
    }

    function formatWindow(start: number, end: number, timeZone: string): string {
        const startDay = formatDay(start, timeZone);
        const startLabel = `${startDay} · ${formatTime(start, timeZone)}`;
        if (start === end) return startLabel;

        const endDay = formatDay(end, timeZone);
        const endTime = formatTime(end, timeZone);
        return `${startLabel} to ${endDay === startDay ? endTime : `${endDay} · ${endTime}`}`;
    }

    function describeWindowEnd(ending: ForecastWindowEnd, end: number, timeZone: string): string {
        if (ending.kind === 'gap') return 'A gap in the forecast follows this window.';
        if (ending.kind === 'outside-daylight') return 'The next reading is outside daylight.';
        if (ending.kind === 'sunset') return `Daylight ends at ${formatTime(ending.timestamp, timeZone)}.`;
        if (ending.kind === 'rating') {
            const { step } = ending;
            const sameDay = formatDay(step.timestamp, timeZone) === formatDay(end, timeZone);
            const time = sameDay ? formatTime(step.timestamp, timeZone) : formatWindow(step.timestamp, step.timestamp, timeZone);
            return `Next reading ${time} · ${statusLabels[step.status]} · ${step.reasons[0]}`;
        }
        return '';
    }

    function formatDaylight(daylight: Daylight, timeZone: string): string {
        if (daylight.polarDay) return 'Daylight all day';
        if (daylight.polarNight) return 'No daylight';
        const { sunrise, sunset } = daylight;
        if (sunrise === undefined && sunset === undefined) return 'Daylight times unavailable';
        return [sunrise === undefined ? 'No sunrise' : `Sunrise ${formatTime(sunrise, timeZone)}`,
            sunset === undefined ? 'No sunset' : `Sunset ${formatTime(sunset, timeZone)}`].join(' · ');
    }

    function groupDays(steps: EvaluatedForecastPoint[], timeZone: string, site: LatLon): ForecastDay[] {
        const formatKey = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
        const byDay = new Map<string, ForecastDay>();
        for (const step of steps) {
            const key = formatKey.format(step.timestamp);
            const day = byDay.get(key);
            if (day) {
                day.steps.push(step);
            } else {
                byDay.set(key, { key, label: formatDay(step.timestamp, timeZone), steps: [step], daylight: daylightFor(step.timestamp, site, timeZone) });
            }
        }
        return Array.from(byDay.values());
    }

    function kpCoverage(steps: EvaluatedForecastPoint[], pending: boolean): string {
        if (pending) return 'Kp loading';
        const count = steps.filter(step => step.kp).length;
        if (count === 0) return 'Kp unavailable for this day';
        return count === steps.length ? 'Kp available' : 'Kp available for some times';
    }

    function describeForecastInterval(steps: EvaluatedForecastPoint[], requested: ForecastInterval): string {
        const spacings = new Set(steps.map((step, index) => index === 0
            ? step.intervalHours
            : (step.timestamp - steps[index - 1].timestamp) / 3_600_000));
        const alternate = requested === 1 ? 3 : 1;
        if (!spacings.has(alternate)) return '';
        return spacings.has(requested)
            ? 'Windy returned a mix of 1-hour and 3-hour samples for this day.'
            : `Windy returned ${alternate}-hour samples for this day.`;
    }

    function formatValue(value: number | undefined, unit = '', decimals = 1): string {
        return value === undefined ? 'Unavailable' : [roundValue(value, decimals), unit].filter(part => part !== '').join(' ');
    }

    $: formatWind = (value: number | undefined, direction?: number) => {
        const speed = formatValue(value === undefined ? undefined : knotsToDisplay(value, displayUnits.wind), displayUnits.wind);
        if (!value || direction === undefined) return speed;

        const compassPoint = compassPoints[Math.round(direction / 22.5) % compassPoints.length];
        return `${speed} from ${compassPoint} (${Math.round(direction) % 360}°)`;
    };

    $: formatTemperature = (value: number | undefined) =>
        formatValue(value !== undefined && displayUnits.temperature === 'F' ? celsiusToFahrenheit(value) : value, '°' + displayUnits.temperature);

    $: formatPrecipitation = (value: number | undefined) =>
        formatValue(
            value !== undefined && displayUnits.precipitation === 'in' ? millimetersToInches(value) : value,
            displayUnits.precipitation,
            displayUnits.precipitation === 'in' ? 3 : 2,
        );
</script>

<style>
    .forecast-panel { display: grid; gap: 12px; padding-bottom: 18px; font-size: 14px; color: #f5f6f7; }
    .context { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px 12px; }
    .coordinates { display: block; font-variant-numeric: tabular-nums; }
    .place-name, strong.coordinates { display: block; font-size: 16px; overflow-wrap: anywhere; }
    .context-note, .profile-controls { grid-column: 1 / -1; }
    .site-actions { display: grid; gap: 6px; }
    .profile-controls { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: end; }
    .interval-picker { display: flex; align-items: center; gap: 6px; }
    .interval-picker > span { flex: 1; font-size: 13px; }
    .interval-picker label { position: relative; display: grid; cursor: pointer; }
    .interval-picker input { position: absolute; inset: 0; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .interval-picker label span { display: grid; min-width: 50px; min-height: 42px; box-sizing: border-box; place-items: center; border: 1px solid #ffffff40; border-radius: 5px; }
    .interval-picker input:checked + span { color: #10191f; background: #83c2ff; font-weight: 700; }
    .interval-picker input:focus-visible + span { outline: 2px solid #83c2ff; outline-offset: 2px; }
    .day-picker { grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; }
    .muted { color: #c5cbd1; font-size: 12px; line-height: 1.4; }
    .forecast-summary { display: grid; gap: 4px; padding: 10px 0; border-block: 1px solid #ffffff30; }
    .window-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 12px; }
    .daylight-filter { display: flex; align-items: center; cursor: pointer; }
    .daylight-filter input { width: 16px; min-height: 16px; margin: 0 3px 0 0; }
    button.next-time { justify-self: start; font-size: 17px; text-align: left; }
    h2, h3, p { margin: 0; }
    h2 { font-size: 15px; }
    h3 { font-size: 14px; }
    label { display: grid; gap: 4px; font-size: 13px; }
    button, input, select {
        box-sizing: border-box;
        min-height: 42px;
        border: 1px solid #ffffff40;
        border-radius: 5px;
        padding: 6px 9px;
        font: inherit;
    }
    input, select { background: #34383c; color: #fff; min-width: 0; width: 100%; }
    option { background: #34383c; color: #fff; }
    button { cursor: pointer; font-weight: 700; }
    .secondary { color: #fff; background: #ffffff12; }
    .primary { color: #10191f; background: #83c2ff; border-color: transparent; }
    .danger { color: #ffc0ba; background: #ffffff12; }
    button:focus-visible, input:focus-visible, select:focus-visible, summary:focus-visible { outline: 2px solid #83c2ff; outline-offset: 2px; }
    .forecast-state > button { margin-top: 8px; }
    .error { color: #ffc0ba; }
    .step { border-top: 1px solid #ffffff26; }
    summary { cursor: pointer; }
    .step-summary {
        display: grid;
        grid-template-columns: 3.5em minmax(0, 1fr) auto;
        align-items: center;
        gap: 8px;
        padding: 6px 2px;
        min-height: 44px;
    }
    .step-summary::-webkit-details-marker { display: none; }
    .step-summary::after { content: '+'; color: #c5cbd1; padding-inline: 5px; }
    .step[open] > summary::after { content: '−'; }
    .map-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 0 0 8px 8px; }
    .map-time-feedback { padding: 0 8px 8px; }
    .step-copy { display: grid; gap: 2px; }
    time { font-weight: 700; font-variant-numeric: tabular-nums; }
    .go { color: #a2e6ae; }
    .caution { color: #ffe095; }
    .no-go { color: #ffb2aa; }
    .incomplete { color: #e0e3e7; }
    dl, .fields { display: grid; gap: 8px 10px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
    dl, ul { margin: 0 0 10px; padding: 0 0 0 8px; }
    ul { padding-inline-start: 24px; }
    dt { color: #c5cbd1; font-size: 12px; }
    dd { margin: 2px 0 0; }
    .footnote { border-top: 1px solid #ffffff26; padding-top: 8px; }
    .settings { display: grid; gap: 10px; border-top: 1px solid #ffffff30; padding-top: 10px; }
    .settings-heading, .actions { display: flex; gap: 8px; align-items: center; justify-content: space-between; }
    .actions { justify-content: flex-start; flex-wrap: wrap; }
    .advanced > summary { padding: 10px 0; }
    .advanced > p { margin-bottom: 8px; }
    .units { grid-template-columns: repeat(3, minmax(0, 1fr)); }
</style>
