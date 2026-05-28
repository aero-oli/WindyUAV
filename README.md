# windy-plugin-uav-forecast

Client-side Windy.com plugin for weather-only UAV suitability checks.

The plugin uses the Windy plugin platform only. It does not run a backend, does not ask users for Windy API keys, and fetches point forecasts from inside Windy with `@windy/fetch.getPointForecastData`.

## Run locally

```bash
npm install
npm start
```

The development build is served at `https://localhost:9999/plugin.js` by the Windy plugin template tooling.

Build and test:

```bash
npm test
npm run build
```

## Publish

This repo includes `.github/workflows/publish-plugin.yml`, following Windy's GitHub Actions publishing flow.

1. Create a Windy Plugins API key at <https://api.windy.com/keys>.
2. Add it to the GitHub repository as an Actions secret named `WINDY_API_KEY`.
3. Run the `publish-plugin` workflow manually from the GitHub Actions tab.

The workflow runs tests, TypeScript, and the production build, creates `plugin.tar`, uploads it as a workflow artifact, then publishes it to Windy when the `publish` input is enabled.

Windy does not allow publishing the same plugin version twice. Before each publish, bump the version in both `package.json` and `src/pluginConfig.ts`.

## What it checks

Users can save and switch between local UAV profiles with limits for sustained wind, gust, precipitation, temperature, CAPE, Kp, optional low cloud cover, and caution margin. Click a Windy map location or open the plugin from a map context location to evaluate forecast days as `GO`, `CAUTION`, or `NO-GO`, then click a day to see the available hour-by-hour forecast steps for that day.

Scoring is always done in normalized internal units: wind/gust in knots, precipitation in mm, temperature in C, CAPE in J/kg, and Kp 0-9. Display units can be set separately for wind, temperature, and precipitation; profile limit inputs use the selected display units and are converted back to the internal units when saved.

Kp is fetched client-side from NOAA/SWPC `noaa-planetary-k-index-forecast.json`. That endpoint currently sends `Access-Control-Allow-Origin: *`. If it fails, the plugin shows `Kp unavailable` and scores the weather without Kp.

## Limitations

This is weather suitability only, not legal flight approval. It does not check NOTAMs, airspace, permissions, FRZs, RID, or local rules.

Surface/forecast-level wind may not equal exact wind at UAV operating height.

Kp is a general geomagnetic indicator and not a guarantee of GNSS performance.

The user remains responsible for flight safety and compliance.
