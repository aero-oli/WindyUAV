# windy-plugin-uav-forecast

Client-side Windy.com plugin for weather-only UAV suitability checks.

The plugin uses the Windy plugin platform only. It does not run a backend, does not ask users for Windy API keys, and fetches point forecasts from inside Windy with `@windy/fetch.getPointForecastData`.

## Install in Windy

1. Sign in to Windy and open [Plugins](https://www.windy.com/plugins).
2. Choose **Load plugin directly from URL** and paste the [UAV Forecast 0.1.2 plugin URL](https://windy-plugins.com/15788978/windy-plugin-uav-forecast/0.1.2/plugin.min.js).
3. Select **Install untrusted plugin**.
4. Open **UAV Forecast** from the Windy menu and pick a point on the map.

## Run locally

```bash
npm install
npm start
```

The development build is served at `https://localhost:9999/plugin.js` by the Windy plugin template tooling.
Open [Windy developer mode](https://www.windy.com/developer-mode) and load that URL to test inside Windy.

Build and test:

```bash
npm test
npm run check
npm run build
```

## Publish

This repo includes `.github/workflows/publish-plugin.yml`, following Windy's GitHub Actions publishing flow.

1. Create a Windy Plugins API key at <https://api.windy.com/keys>.
2. Add it to the GitHub repository as an Actions secret named `WINDY_API_KEY`.
3. Run the `publish-plugin` workflow manually from the GitHub Actions tab.
4. Copy the new install URL from the **Publish Plugin** step and update the link in [Install in Windy](#install-in-windy).

Pull requests run tests, TypeScript and the production build. A manual run also creates and uploads `plugin.tar` and publishes it to Windy when the `publish` input is enabled.

Windy requires a higher version for each release. Before publishing, update the version in `package.json`, `package-lock.json` and `src/pluginConfig.ts`.

## What it checks

Pick a Windy map point and select a drone profile. The panel shows the next forecast step within core limits, then the available times for the selected day. Times use the map point’s time zone. Expand a row to see values and the reasons behind its rating. Precipitation is the amount accumulated in the Windy forecast interval ending at the displayed time.

Settings contains profile limits, display units and additional checks. Changing display units leaves stored thresholds and ratings unchanged. Profile edits use the displayed units for that editing session.

Wind, gust, precipitation and temperature are core checks. A missing core value or a configured low-cloud limit with no cloud data gives `Incomplete`. A known breach gives `Over limit` even when other data is missing. CAPE and NOAA/SWPC Kp are additional checks applied when available, with gaps shown in the panel. The current Windy point forecast does not supply CAPE or aggregate low cloud cover.

## Limitations

This is weather suitability only, not legal flight approval. It does not check NOTAMs, airspace, permissions, FRZs, RID, or local rules.

Surface/forecast-level wind may not equal exact wind at UAV operating height.

Kp is a general geomagnetic indicator and not a guarantee of GNSS performance.

The user remains responsible for flight safety and compliance.
