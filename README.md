# WindyUAV

Pick a point on the Windy map and check the forecast against the limits you set for your drone. WindyUAV shows the next forecast window within your core limits and explains what drives each rating.

[Install in Windy](#install-in-windy)

![WindyUAV beside the Windy map, showing UKV ratings for Birmingham and a precipitation limit breach at 15:00](docs/screenshots/forecast-desktop.jpg)

*UKV forecast for Birmingham, with the next time within core limits shown above the day’s forecast.*

## Install in Windy

1. Sign in to Windy and open [Plugins](https://www.windy.com/plugins).
2. Choose **Load plugin directly from URL** and paste the [WindyUAV 0.1.12 plugin URL](https://windy-plugins.com/15788978/windy-plugin-uav-forecast/0.1.12/plugin.min.js).
3. Select **Install untrusted plugin**.
4. Open **WindyUAV** from the Windy menu and pick a point on the map.

## Forecast and profiles

The plugin follows the weather forecast model selected in Windy. When viewing Radar, Satellite or another layer without a weather forecast model, it keeps the last weather model used while the plugin is open. When opened on one of those layers, it uses Windy’s preferred weather model or ECMWF if no supported preference is available. The forecast panel shows the model used.

Open from a point on the map to check that location, or open from the Windy menu to check the map centre. The forecast header shows the selected coordinates and the nearest named place when available. Choose **Change location** to pick another point, or **Copy site link** to share the full-precision pin with someone who has the plugin installed.

Select the next forecast window to jump to its first reading. A window groups consecutive forecast samples within limits and explains the next limiting reading, daylight cutoff or data gap when known. A single passing sample is labelled separately. Sunrise and sunset use the selected point and its time zone. Turn on **Daylight only** to limit the window to daylight samples.

Choose **1 h** or **3 h** under **Forecast interval**. The first visit follows Windy’s forecast interval preference. WindyUAV remembers later choices on that device. Windy controls hourly availability, and the panel tells you when it returns a different interval for the selected day.

Open a reading to see the surface wind speed and direction, gusts, temperature and the precipitation amount for the interval ending at that time. Direction indicates where the wind is coming from. Use **Show on map** to set Windy’s timeline to that reading. **Wind at 100 m** opens Windy’s wind layer at 100 metres above model terrain when that level is available for the forecast model. The rain rating compares average rates against your profile limit, which is expressed as an amount over three hours. Enter zero for dry conditions only.

Choose **Edit aircraft limits** beside the profile selector. The starter is labelled **Example profile** until you confirm the limits. You can save a profile for each aircraft, set a caution margin and choose the display units you prefer. Switching display units keeps the saved limits intact.

To move saved profiles to another device, use **Export profiles** in the aircraft limits editor, then open the JSON file with **Import profiles** on the other device. Import adds profiles alongside the ones already saved and skips identical copies.

To remove a profile, select it in the **Drone profile** dropdown, open **Edit aircraft limits**, then choose **Delete profile** and confirm.

<p>
  <img src="docs/screenshots/forecast-mobile.png" width="320" alt="Phone-width forecast panel with the 15:00 precipitation breach expanded">
  <img src="docs/screenshots/profile-settings.png" width="320" alt="Phone-width profile editor with wind, gust, precipitation and temperature limits and display unit controls">
</p>

## How ratings work

| Rating | What it means |
| --- | --- |
| **Within core limits** | The required weather readings are available and within the profile limits. |
| **Caution** | A reading is near a limit, or the forecast includes showery precipitation. |
| **Over limit** | At least one known reading exceeds a profile limit. |
| **Incomplete** | A required reading is unavailable and no known reading exceeds a limit. |

Wind, gusts, precipitation and temperature are required. A low-cloud limit also requires low-cloud data. Missing required fields are named beside the rating. CAPE is checked when available. NOAA/SWPC Kp uses the matching three-hour period and is shown as an advisory against your profile threshold. The current Windy point forecast omits CAPE and aggregate low-cloud cover.

This is a weather check. Check airspace, NOTAMs, permissions and local requirements separately. Surface wind can differ from wind at flight height, and local GNSS reception can vary even when Kp is low.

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
3. Update the version in `package.json`, `package-lock.json` and `src/pluginConfig.ts`, then push the release to `main`.

Every push and pull request runs the tests, Svelte check and production build. A push to `main` publishes versions newer than the version in [Install in Windy](#install-in-windy). After Windy serves the new bundle, the workflow creates a GitHub release with the install URL and a changelog since the previous Windy release. It then commits the updated install link to `main`.

Windy requires a higher version for each release. You can also run `publish-plugin` manually from GitHub Actions to save `plugin.tar`. Run it on `main` with **Publish** enabled to retry a release or finish updating its link.
