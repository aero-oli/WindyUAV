<div class="uav-panel">
    <div class="summary">
        <div>
            <div class="eyebrow">Selected point</div>
            <div class="coords">
                {selectedLocation ? formatCoord(selectedLocation.lat, selectedLocation.lon) : 'No point selected'}
            </div>
        </div>
        <div class:go={overallStatus === 'GO'} class:caution={overallStatus === 'CAUTION'} class:nogo={overallStatus === 'NO-GO'} class="status-badge">
            {overallStatus}
        </div>
    </div>

    <div class="meta">
        <div>{forecast ? forecast.modelLabel : 'Forecast model unavailable'}</div>
        <div>{forecast ? forecast.source : 'Click the Windy map to load a forecast'}</div>
        <div>{kp.label}</div>
    </div>

    {#if loading}
        <div class="notice">Loading forecast...</div>
    {:else if error}
        <div class="notice error" role="alert">{error}</div>
    {/if}

    <form class="limits" on:submit|preventDefault={saveProfile}>
        <h2>UAV profile limits</h2>
        <div class="profile-controls">
            <label>
                <span>Drone profile</span>
                <select bind:value={selectedProfileId} on:change={selectProfile}>
                    {#each profiles as profile}
                        <option value={profile.id}>{profile.profileName}</option>
                    {/each}
                </select>
            </label>
            <button type="button" class="secondary-button" on:click={addProfile}>New profile</button>
        </div>
        <label>
            <span>Profile name</span>
            <input bind:value={limits.profileName} aria-label="Profile name" />
        </label>
        <div class="limit-grid">
            <label><span>Max wind {displayUnits.wind}</span><input type="number" min="0" step="0.1" bind:value={limitInputs.maxWind} /></label>
            <label><span>Max gust {displayUnits.wind}</span><input type="number" min="0" step="0.1" bind:value={limitInputs.maxGust} /></label>
            <label><span>Max precip {displayUnits.precipitation}</span><input type="number" min="0" step="0.1" bind:value={limitInputs.maxPrecip} /></label>
            <label><span>Min temp {displayUnits.temperature}</span><input type="number" step="0.5" bind:value={limitInputs.minTemp} /></label>
            <label><span>Max temp {displayUnits.temperature}</span><input type="number" step="0.5" bind:value={limitInputs.maxTemp} /></label>
            <label><span>Max CAPE</span><input type="number" min="0" step="10" bind:value={limitInputs.maxCape} /></label>
            <label><span>Max Kp</span><input type="number" min="0" max="9" step="0.1" bind:value={limitInputs.maxKp} /></label>
            <label><span>Caution margin %</span><input type="number" min="0" max="100" step="1" bind:value={limitInputs.cautionMargin} /></label>
            <label>
                <span>Max low cloud %</span>
                <input type="number" min="0" max="100" step="1" bind:value={limitInputs.maxLowCloud} placeholder="optional" />
            </label>
        </div>
        <div class="action-row">
            <button type="submit" class="save-button">Save profile</button>
            {#if profileMessage}
                <span class="save-message" aria-live="polite">{profileMessage}</span>
            {/if}
        </div>
    </form>

    <form class="units" on:submit|preventDefault={saveUnitPreferences}>
        <h2>Display units</h2>
        <div class="unit-grid">
            <label>
                <span>Wind</span>
                <select value={displayUnits.wind} on:change={changeWindUnit}>
                    <option value="kt">kt</option>
                    <option value="mph">mph</option>
                    <option value="km/h">km/h</option>
                    <option value="m/s">m/s</option>
                </select>
            </label>
            <label>
                <span>Temperature</span>
                <select value={displayUnits.temperature} on:change={changeTemperatureUnit}>
                    <option value="C">C</option>
                    <option value="F">F</option>
                </select>
            </label>
            <label>
                <span>Precipitation</span>
                <select value={displayUnits.precipitation} on:change={changePrecipitationUnit}>
                    <option value="mm">mm</option>
                    <option value="in">in</option>
                </select>
            </label>
        </div>
        <div class="action-row">
            <button type="submit" class="save-button">Save units</button>
            {#if unitsMessage}
                <span class="save-message" aria-live="polite">{unitsMessage}</span>
            {/if}
        </div>
    </form>

    <div class="limitations" aria-label="Important limitations">
        Weather suitability only. Not legal flight approval. Surface forecast wind may not match UAV operating height.
        Kp is a general geomagnetic indicator, not a GNSS guarantee. Pilot remains responsible for safety and compliance.
    </div>

    {#if forecast}
        <div class="keys">Forecast fields: {forecast.rawKeys.join(', ')}</div>
    {/if}

    <div class="days" aria-label="Forecast days">
        {#if forecastDays.length === 0 && !loading}
            <div class="empty">Open the plugin from a map point or click the map to evaluate UAV weather.</div>
        {/if}

        {#each forecastDays as day}
            <button
                type="button"
                class:selected={day.key === selectedDayKey}
                class="day-button"
                on:click={() => (selectedDayKey = day.key)}
                aria-pressed={day.key === selectedDayKey}
            >
                <span>{day.label}</span>
                <span class:go={day.status === 'GO'} class:caution={day.status === 'CAUTION'} class:nogo={day.status === 'NO-GO'} class="status-pill">
                    {day.status}
                </span>
            </button>
        {/each}
    </div>

    {#if selectedDay}
        <div class="day-detail">
            <h2>{selectedDay.label} hour by hour</h2>
            <div class="meta">
                Showing {selectedDay.steps.length} available Windy forecast step{selectedDay.steps.length === 1 ? '' : 's'} for this day.
            </div>
        </div>
    {/if}

    <div class="steps" aria-label="Selected day forecast time steps">
        {#each selectedDay?.steps ?? [] as step}
            <article class="step">
                <div class="step-header">
                    <time datetime={new Date(step.timestamp).toISOString()}>{formatHour(step.timestamp)}</time>
                    <span class:go={step.status === 'GO'} class:caution={step.status === 'CAUTION'} class:nogo={step.status === 'NO-GO'} class="status-pill">
                        {step.status}
                    </span>
                </div>
                <dl>
                    <div><dt>Wind</dt><dd>{formatWind(step.windKt)}</dd></div>
                    <div><dt>Gust</dt><dd>{formatWind(step.gustKt)}</dd></div>
                    <div><dt>Rain</dt><dd>{formatPrecip(step.precipMm)}</dd></div>
                    <div><dt>Temp</dt><dd>{formatTemp(step.tempC)}</dd></div>
                    <div><dt>CAPE</dt><dd>{formatMaybe(step.cape, 'J/kg', 0)}</dd></div>
                    <div><dt>Kp</dt><dd>{step.kp ? `${step.kp.kp.toFixed(1)} (${step.kp.source})` : 'unavailable'}</dd></div>
                </dl>
                <div class="reasons">
                    <div class="why">Why?</div>
                    <ul>
                        {#each step.reasons as reason}
                            <li>{reason}</li>
                        {/each}
                    </ul>
                </div>
            </article>
        {/each}
    </div>
</div>

<script lang="ts">
    import { onMount } from 'svelte';

    import { fetchForecast } from './lib/forecast';
    import { fetchKpForecast } from './lib/kp';
    import { evaluateForecast, worstStatus } from './lib/scoring';
    import {
        createProfile,
        loadDisplayUnits,
        loadProfileState,
        saveDisplayUnits,
        saveProfileState,
    } from './lib/storage';
    import {
        celsiusToFahrenheit,
        displayToKnots,
        fahrenheitToCelsius,
        inchesToMillimeters,
        knotsToDisplay,
        millimetersToInches,
        roundValue,
    } from './lib/units';

    import type { LatLon } from '@windy/interfaces';
    import type {
        DisplayUnits,
        EvaluatedForecastPoint,
        ForecastDay,
        ForecastResult,
        KpResult,
        SuitabilityStatus,
        UavLimits,
        UavProfile,
    } from './lib/types';

    interface LimitInputs {
        maxWind: number;
        maxGust: number;
        maxPrecip: number;
        minTemp: number;
        maxTemp: number;
        maxCape: number;
        maxKp: number;
        cautionMargin: number;
        maxLowCloud: number | '';
    }

    export let selectedLocation: LatLon | null = null;

    const initialProfileState = loadProfileState();

    let profiles: UavProfile[] = initialProfileState.profiles;
    let selectedProfileId = initialProfileState.selectedProfileId;
    let limits: UavLimits = cloneLimits(
        profiles.find(profile => profile.id === selectedProfileId) ?? profiles[0],
    );
    let displayUnits: DisplayUnits = loadDisplayUnits();
    let limitInputs: LimitInputs = limitsToInputs(limits, displayUnits);
    let forecast: ForecastResult | null = null;
    let kp: KpResult = { status: 'unavailable', label: 'Kp unavailable', points: [] };
    let loading = false;
    let error: string | null = null;
    let requestId = 0;
    let selectedDayKey: string | null = null;
    let profileMessage = '';
    let unitsMessage = '';
    let messageTimer: ReturnType<typeof setTimeout> | null = null;

    $: evaluatedSteps = forecast
        ? evaluateForecast(forecast.steps, limits, kp.points)
        : ([] as EvaluatedForecastPoint[]);
    $: overallStatus =
        evaluatedSteps.length > 0 ? worstStatus(evaluatedSteps.map(step => step.status)) : 'CAUTION';
    $: forecastDays = groupStepsByDay(evaluatedSteps);
    $: if (forecastDays.length > 0 && !forecastDays.some(day => day.key === selectedDayKey)) {
        selectedDayKey = forecastDays[0].key;
    }
    $: selectedDay = forecastDays.find(day => day.key === selectedDayKey) ?? null;
    $: if (selectedLocation) {
        void loadForecastForLocation(selectedLocation);
    }

    const loadForecastForLocation = async (location: LatLon) => {
        const id = ++requestId;
        loading = true;
        error = null;

        try {
            const [forecastResult, kpResult] = await Promise.all([fetchForecast(location), fetchKpForecast()]);
            if (id !== requestId) {
                return;
            }
            forecast = forecastResult;
            kp = kpResult;
            selectedDayKey = null;
        } catch (err) {
            if (id !== requestId) {
                return;
            }
            forecast = null;
            error = err instanceof Error ? err.message : 'Unable to load Windy forecast data';
        } finally {
            if (id === requestId) {
                loading = false;
            }
        }
    };

    function cloneLimits(profile: UavProfile): UavLimits {
        const { id: _id, ...profileLimits } = profile;
        return { ...profileLimits };
    }

    function limitsToInputs(profileLimits: UavLimits, units: DisplayUnits): LimitInputs {
        return {
            maxWind: roundValue(knotsToDisplay(profileLimits.maxWindKt, units.wind)),
            maxGust: roundValue(knotsToDisplay(profileLimits.maxGustKt, units.wind)),
            maxPrecip: roundValue(
                units.precipitation === 'in'
                    ? millimetersToInches(profileLimits.maxPrecipMm)
                    : profileLimits.maxPrecipMm,
                units.precipitation === 'in' ? 2 : 1,
            ),
            minTemp: roundValue(
                units.temperature === 'F'
                    ? celsiusToFahrenheit(profileLimits.minTempC)
                    : profileLimits.minTempC,
            ),
            maxTemp: roundValue(
                units.temperature === 'F'
                    ? celsiusToFahrenheit(profileLimits.maxTempC)
                    : profileLimits.maxTempC,
            ),
            maxCape: profileLimits.maxCape,
            maxKp: profileLimits.maxKp,
            cautionMargin: profileLimits.cautionMarginPercent,
            maxLowCloud: profileLimits.maxLowCloudCoverPercent ?? '',
        };
    }

    function inputsToLimits(inputs: LimitInputs, profileName: string, units: DisplayUnits): UavLimits {
        const maxLowCloud = inputs.maxLowCloud === '' ? undefined : Number(inputs.maxLowCloud);

        return {
            profileName: profileName.trim() || 'Unnamed UAV profile',
            maxWindKt: roundValue(displayToKnots(Number(inputs.maxWind), units.wind)),
            maxGustKt: roundValue(displayToKnots(Number(inputs.maxGust), units.wind)),
            maxPrecipMm: roundValue(
                units.precipitation === 'in'
                    ? inchesToMillimeters(Number(inputs.maxPrecip))
                    : Number(inputs.maxPrecip),
                2,
            ),
            minTempC: roundValue(
                units.temperature === 'F'
                    ? fahrenheitToCelsius(Number(inputs.minTemp))
                    : Number(inputs.minTemp),
            ),
            maxTempC: roundValue(
                units.temperature === 'F'
                    ? fahrenheitToCelsius(Number(inputs.maxTemp))
                    : Number(inputs.maxTemp),
            ),
            maxCape: Number(inputs.maxCape),
            maxKp: Number(inputs.maxKp),
            maxLowCloudCoverPercent: maxLowCloud,
            cautionMarginPercent: Number(inputs.cautionMargin),
        };
    }

    const persistProfiles = (nextProfiles = profiles, nextSelectedId = selectedProfileId) => {
        profiles = nextProfiles;
        selectedProfileId = nextSelectedId;
        saveProfileState({ profiles, selectedProfileId });
    };

    const showMessage = (kind: 'profile' | 'units', message: string) => {
        if (messageTimer) {
            clearTimeout(messageTimer);
        }

        if (kind === 'profile') {
            profileMessage = message;
        } else {
            unitsMessage = message;
        }

        messageTimer = setTimeout(() => {
            if (kind === 'profile') {
                profileMessage = '';
            } else {
                unitsMessage = '';
            }
        }, 2500);
    };

    const selectProfile = () => {
        const selectedProfile = profiles.find(profile => profile.id === selectedProfileId);
        if (!selectedProfile) {
            return;
        }

        limits = cloneLimits(selectedProfile);
        limitInputs = limitsToInputs(limits, displayUnits);
        saveProfileState({ profiles, selectedProfileId });
        showMessage('profile', `Loaded ${selectedProfile.profileName}`);
    };

    const saveProfile = () => {
        const savedLimits = inputsToLimits(limitInputs, limits.profileName, displayUnits);
        const nextProfiles = profiles.map(profile =>
            profile.id === selectedProfileId ? { ...savedLimits, id: profile.id } : profile,
        );

        persistProfiles(nextProfiles);
        limits = { ...savedLimits };
        limitInputs = limitsToInputs(limits, displayUnits);
        showMessage('profile', `Saved ${savedLimits.profileName}`);
    };

    const addProfile = () => {
        const nextProfile = createProfile(`UAV profile ${profiles.length + 1}`);
        persistProfiles([...profiles, nextProfile], nextProfile.id);
        limits = cloneLimits(nextProfile);
        limitInputs = limitsToInputs(limits, displayUnits);
        showMessage('profile', `Created ${nextProfile.profileName}`);
    };

    const changeDisplayUnits = (nextUnits: DisplayUnits) => {
        const currentLimits = inputsToLimits(limitInputs, limits.profileName, displayUnits);
        displayUnits = nextUnits;
        limits = currentLimits;
        limitInputs = limitsToInputs(currentLimits, nextUnits);
        saveDisplayUnits(displayUnits);
        showMessage('units', 'Units changed');
    };

    const changeWindUnit = (event: Event) => {
        changeDisplayUnits({
            ...displayUnits,
            wind: (event.currentTarget as HTMLSelectElement).value as DisplayUnits['wind'],
        });
    };

    const changeTemperatureUnit = (event: Event) => {
        changeDisplayUnits({
            ...displayUnits,
            temperature: (event.currentTarget as HTMLSelectElement).value as DisplayUnits['temperature'],
        });
    };

    const changePrecipitationUnit = (event: Event) => {
        changeDisplayUnits({
            ...displayUnits,
            precipitation: (event.currentTarget as HTMLSelectElement).value as DisplayUnits['precipitation'],
        });
    };

    const saveUnitPreferences = () => {
        saveDisplayUnits(displayUnits);
        displayUnits = { ...displayUnits };
        showMessage('units', 'Units saved');
    };

    const getDayKey = (timestamp: number): string => {
        const parts = new Intl.DateTimeFormat('en-CA', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).formatToParts(new Date(timestamp));
        const part = (type: string) => parts.find(item => item.type === type)?.value ?? '';
        return `${part('year')}-${part('month')}-${part('day')}`;
    };

    const formatDay = (timestamp: number): string =>
        new Intl.DateTimeFormat(undefined, {
            weekday: 'short',
            day: '2-digit',
            month: 'short',
        }).format(new Date(timestamp));

    const groupStepsByDay = (steps: EvaluatedForecastPoint[]): ForecastDay[] => {
        const byDay = new Map<string, EvaluatedForecastPoint[]>();
        steps.forEach(step => {
            const key = getDayKey(step.timestamp);
            byDay.set(key, [...(byDay.get(key) ?? []), step]);
        });

        return Array.from(byDay.entries()).map(([key, daySteps]) => ({
            key,
            label: formatDay(daySteps[0].timestamp),
            status: worstStatus(daySteps.map(step => step.status) as SuitabilityStatus[]),
            steps: daySteps,
        }));
    };

    const formatCoord = (lat: number, lon: number): string => `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

    const formatHour = (timestamp: number): string =>
        new Intl.DateTimeFormat(undefined, {
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(timestamp));

    const formatMaybe = (value: number | undefined, unit: string, decimals = 1): string =>
        value === undefined ? '-' : `${value.toFixed(decimals).replace(/\.0$/, '')} ${unit}`;

    const formatWind = (value: number | undefined): string => {
        if (value === undefined) {
            return '-';
        }
        const converted = knotsToDisplay(value, displayUnits.wind);
        return formatMaybe(converted, displayUnits.wind, displayUnits.wind === 'm/s' ? 1 : 0);
    };

    const formatTemp = (value: number | undefined): string => {
        if (value === undefined) {
            return '-';
        }
        const converted =
            displayUnits.temperature === 'F' ? celsiusToFahrenheit(value) : value;
        return formatMaybe(converted, displayUnits.temperature, 0);
    };

    const formatPrecip = (value: number | undefined): string => {
        if (value === undefined) {
            return '-';
        }
        const converted =
            displayUnits.precipitation === 'in' ? millimetersToInches(value) : value;
        return formatMaybe(converted, displayUnits.precipitation, displayUnits.precipitation === 'in' ? 2 : 1);
    };

    onMount(() => {
        void fetchKpForecast().then(result => {
            kp = result;
        });
    });
</script>

<style lang="less">
    .uav-panel {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding-bottom: 24px;
    }

    .summary,
    .step-header {
        align-items: center;
        display: flex;
        justify-content: space-between;
        gap: 8px;
    }

    .eyebrow,
    dt,
    .why {
        color: #9da3aa;
        font-size: 11px;
        text-transform: uppercase;
    }

    .coords {
        font-size: 16px;
        font-weight: 700;
    }

    .status-badge,
    .status-pill {
        border-radius: 4px;
        color: #111;
        font-weight: 800;
        letter-spacing: 0;
        padding: 5px 8px;
        white-space: nowrap;
    }

    .status-badge {
        font-size: 18px;
    }

    .status-pill {
        font-size: 12px;
    }

    .go {
        background: #5fd17a;
    }

    .caution {
        background: #ffd15c;
    }

    .nogo {
        background: #ff6b6b;
    }

    .meta,
    .limitations,
    .keys,
    .notice,
    .empty {
        color: #c9ced4;
        font-size: 12px;
        line-height: 1.45;
    }

    .notice,
    .limitations,
    .step {
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        padding: 10px;
    }

    .error {
        border-color: #ff6b6b;
        color: #ffd3d3;
    }

    .limits,
    .units {
        border-top: 1px solid rgba(255, 255, 255, 0.14);
        padding-top: 12px;
    }

    h2 {
        font-size: 15px;
        margin: 0 0 10px;
    }

    label {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
    }

    input,
    select {
        background: #34383c;
        border: 1px solid rgba(255, 255, 255, 0.18);
        border-radius: 4px;
        color: white;
        min-width: 0;
        padding: 7px;
    }

    option {
        background: #34383c;
        color: white;
    }

    .limit-grid,
    .unit-grid,
    dl {
        display: grid;
        gap: 8px;
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .limit-grid,
    .unit-grid {
        margin-top: 8px;
    }

    .unit-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .save-button {
        background: #4ca3ff;
        border: 0;
        border-radius: 4px;
        color: #07111d;
        cursor: pointer;
        font-weight: 800;
        margin-top: 10px;
        padding: 8px 10px;
    }

    .secondary-button {
        align-self: end;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 4px;
        color: white;
        cursor: pointer;
        font-weight: 700;
        padding: 8px 10px;
    }

    .profile-controls,
    .action-row {
        align-items: end;
        display: grid;
        gap: 8px;
        grid-template-columns: minmax(0, 1fr) auto;
        margin-bottom: 8px;
    }

    .action-row {
        align-items: center;
        margin: 10px 0 0;
    }

    .save-message {
        color: #9ed6ff;
        font-size: 12px;
        font-weight: 700;
    }

    .days,
    .steps {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .day-button {
        align-items: center;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 6px;
        color: white;
        cursor: pointer;
        display: flex;
        font-weight: 700;
        justify-content: space-between;
        padding: 10px;
        text-align: left;
    }

    .day-button.selected {
        border-color: #4ca3ff;
        box-shadow: inset 3px 0 0 #4ca3ff;
    }

    time {
        font-weight: 700;
    }

    dl {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin: 8px 0;
    }

    dd {
        margin: 2px 0 0;
    }

    ul {
        margin: 4px 0 0;
        padding-left: 16px;
    }

    li {
        line-height: 1.45;
    }

    @media (max-width: 420px) {
        dl {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .unit-grid {
            grid-template-columns: 1fr;
        }

        .profile-controls,
        .action-row {
            grid-template-columns: 1fr;
        }
    }
</style>
