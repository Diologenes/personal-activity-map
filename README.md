# Waypoints

[![Latest release](https://img.shields.io/github/v/release/cappuccino-ape/waypoints?style=flat)](https://github.com/cappuccino-ape/waypoints/releases/latest)
[![Total downloads](https://img.shields.io/github/downloads/cappuccino-ape/waypoints/total?style=flat)](https://github.com/cappuccino-ape/waypoints/releases)

[![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat&logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Electron-47848F?style=flat&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![PGlite](https://img.shields.io/badge/PGlite-4169E1?style=flat&logo=postgresql&logoColor=white)](https://pglite.dev/)
[![PostGIS](https://img.shields.io/badge/PostGIS-336791?style=flat)](https://postgis.net/)
[![MapLibre](https://img.shields.io/badge/MapLibre-396CB2?style=flat&logo=maplibre&logoColor=white)](https://maplibre.org/)
[![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat&logo=openstreetmap&logoColor=white)](https://www.openstreetmap.org/)

Waypoints brings your Garmin Connect activities and local FIT and GPX files together in one desktop app. See where you've been on a map of your GPS tracks and compare your distance and activity time across years.

[Waypoints website](https://cappuccino-ape.github.io/waypoints-website/) · [Downloads and installation instructions for macOS (Apple Silicon) and Windows (x64)](https://github.com/cappuccino-ape/waypoints/releases)

## Explore your activities

### Map

Explore all your GPS tracks on one map or filter by year and activity.

[![Default map showing routes around Hanover and the Deister hills](docs/images/map-1.webp)](docs/images/map-1.webp)

Zoom in to see how your routes connect. Use **Line width** to distinguish overlapping tracks. Open **Map theme** in the bottom right of the map to switch between **Light**, **Dark** and **Satellite**. The map and route planner share this choice, along with your hillshade and contour settings.

[![Dark map with yellow routes around Lake Maschsee and southern Hanover](docs/images/map-2.webp)](docs/images/map-2.webp)

### Activity details and elevation profile

Click a route on the map or an activity name in the list to open the original GPS track. The overview simplifies tracks with a 10-meter tolerance. The detail view uses the full route and marks the start with **A** and the finish with **B**.

Hover over the elevation profile to follow your position on the map. The tooltip shows elapsed time, distance, elevation, speed, and heart rate at that point. A dash indicates a missing measurement.

[![Elevation profile for a ride near Bodenwerder with a map tooltip showing speed and heart rate at the selected point](docs/images/map-3.webp)](docs/images/map-3.webp)

Turn on **Unique sections** to see which stretches you covered only on this activity. The app highlights them in pink and shows their share of the route. The app divides the route into pieces of up to 10 meters. A piece counts as shared if any other track, including a hidden one, passes within 25 meters of its midpoint. This includes crossings and travel in either direction. The map omits unique stretches shorter than 30 meters unless the entire recording leg is unique.

[![Dark detail map with unique sections highlighted in pink near Gronau](docs/images/map-4.webp)](docs/images/map-4.webp)

### Activities and yearly statistics

Use the arrows beside the year to compare yearly totals, averages, and your longest activities. The monthly chart shows how your distance varied over the year.

Each activity card shows distance, duration, average speed, elevation gain, average and maximum heart rate, and calories when available. The footer identifies the recording device and import source. Activities without GPS tracks still appear in the list.

[![Yearly statistics and monthly distance chart above three activity cards showing distance, speed, elevation gain, and heart rate](docs/images/stats-1.webp)](docs/images/stats-1.webp)

Select **Hide** to exclude an activity from the map and statistics while keeping it in the list. You can show it again later or delete its local copy.

## Route planner

Open **Activities → Planned activities** and select **New adventure**. Choose cycling or walking, then add waypoints on the map. Turn on **Past activities** to see where you’ve already been. Select **Round trip** to route back to your starting point.

[![Route planner showing a yellow cycling loop around Lake Maschsee over grey tracks from past activities](docs/images/plan.webp)](docs/images/plan.webp)

Check the distance, elevation gain, and elevation profile. Adjust **Avg. speed** to see how long the route will take. Select **Save** and give your route a name. You can reopen it under **Planned activities** to edit it or export it as a GPX file.

## Run the app

To run the desktop app from the source code, you need Node.js 22.22.3 or later in the 22.x series, 24.15.0 or later in the 24.x series, or 26 or newer. Run these commands from the project folder.

```sh
npm install
npm start
```

## Import your activities

- **Garmin Connect.** While signed in to Garmin Connect in your browser, create a personal API key. Save it in **Settings** in the desktop app, then open **Activities** and select **Import Garmin activities**. Use the same button whenever you want to import new activities. [Personal API key settings in Garmin Connect](https://connect.garmin.com/app/settings/personalApiToken)
- **Local FIT and GPX files.** In **Activities**, open the three-dot menu beside **Import Garmin activities** and choose **Import FIT and GPX files**. Select any combination of `.fit`, `.fit.gz`, `.gpx` and `.gpx.gz` files. You can import local files without a Garmin account or API key. The app reports how many files it imported, skipped as duplicates, or failed to import.

Each GPX file becomes one activity. It needs a track segment with at least two points and a valid track point timestamp. The app uses the first available track timestamp as the activity date. Planned tracks with timestamps are imported like recorded tracks.

## Where your data is stored

The app keeps imported activities, GPS tracks, and Garmin downloads on this device. An internet connection is needed to import from Garmin Connect and load the OpenStreetMap basemap from OpenFreeMap.

The Satellite map theme loads imagery from [Mapterhorn](https://mapterhorn.com/attribution/). Hillshade and contour lines use elevation tiles from the same provider. Requests reveal your IP address and the map area in view (see the [privacy policy](https://mapterhorn.com/privacy-policy/)). To avoid these requests, open **Map theme** in the bottom right of the map, choose **Light** or **Dark** and turn off **Hillshade** and **Contour lines**.

To open the folder from the app, go to **Settings → Local data → Open data folder**. You can also find `CappuccinoApe/Waypoints/LocalAppData` inside the application data folder for your system.

| Platform | Application data folder                  |
| -------- | ---------------------------------------- |
| macOS    | `~/Library/Application Support`          |
| Windows  | `%APPDATA%`                              |
| Linux    | `~/.config` or `$XDG_CONFIG_HOME` if set |

The folder contains `pglite/` for activities and routes, `garmin-downloads/` for downloaded Garmin archives, and `settings.json` for the Garmin API key, which is stored in plain text.

The app creates a fresh database on first use. It leaves older SQLite files untouched. Import your activities again to populate the new database. Quit the app before copying or removing the entire `pglite/` directory.

Use **Activities → three-dot menu → Delete local data** to remove all imported activities and downloaded Garmin files from this device.

## Development

Copy `.env.example` to `.env` in the project root and uncomment the settings you want to test. Restart with `npm start` after changes. Packaged apps ignore this file.

- `APP_ENABLED=false` shows the update notice and quits the app.
- `LATEST_VERSION` simulates a release (e.g. `1.2.2`) without querying the GitHub API.
- `UPDATE_URL` sets the HTTPS link in that notice. Leave it empty to hide the link.
- `VALHALLA_DEMO_SERVER` overrides `valhallaDemoServer`. Disabling the community server resets a community selection to **No routing**.

Choose a routing provider under **Settings → Route planning**. The default is **No routing**. The Valhalla community server requires no account. [Transitland](https://www.transit.land/documentation) and [overpass.ch](https://overpass.ch/signup) use separate API keys encrypted locally with Electron safeStorage. Switching providers keeps both keys.

For overpass.ch, use an **All APIs** key with routing and elevation access. Each newly routed walking or cycling leg also requests an [elevation profile](https://overpass.ch/docs/elevation) at 30 m intervals. The service may increase the interval for long legs. If elevation is unavailable, the route remains usable without those samples. The console logs request URLs including the overpass.ch key, so remove it before sharing logs.

The Electron main process handles database access, FIT decoding and GPX parsing directly. PostGIS stores each track as a WGS 84 MultiLineString, generates its simplified preview and computes unique sections in the `unique_sections` database function. On import, a trigger groups up to 64 consecutive GPS edges per recording leg into each row of `completed_activity_route_parts`. A GiST index finds nearby parts for each sample without scanning entire routes. Only the resulting geometry and percentage are sent to the renderer for this comparison. Elevation, timestamps, speed and heart rate are stored in JSONB arrays aligned with the points in each recording leg.

The [PGlite PostGIS extension](https://www.npmjs.com/package/@electric-sql/pglite-postgis) is experimental. Keep both Electric SQL packages on matching versions. The packaged app includes the extension's license in its third-party notices.

| Command               | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `npm run typecheck`   | Check TypeScript and Angular templates.                       |
| `npm run lint`        | Check code and formatting.                                    |
| `npm run lint:fix`    | Apply lint and formatting fixes.                              |
| `npm run db:generate` | Generate a migration after changing the PostgreSQL schema.    |
| `npm run package`     | Package the Electron app.                                     |
| `npm run make`        | Build distributables using the project's Forge configuration. |

### Electron end-to-end tests and screenshots

Run `npm run e2e` to build the app and run all Playwright tests. Run `npm run e2e:ui` to open Playwright UI Mode. Use `npm run e2e -- map.spec.ts` for one file or `npm run e2e -- --list` to list tests. Each UI capture saves an unmasked 1440 × 900 PNG in `out/screenshots/` and separately checks a visual baseline with map content hidden. See the [visual regression guide](e2e-tests/README.md#visual-regression-tests) for platform baselines and updates. Map backgrounds need internet access.

The [E2E suite](e2e-tests/README.md) uses a temporary Electron profile with 171 completed activities and nine planned tours. Completed tracks use modified GPS coordinates and simulated measurements. Eight planned tours use data from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

### Load-test the map

Quit the app before seeding. Only one process can use a PGlite directory at a time. The seed script creates the database if needed.

Run `npm run db:seed` to append 1,000 random runs or `npm run db:seed -- 5000` to append 5,000. Restart with `npm start` and select all years.

Each run adds activities to the existing database, even if the activities table is empty. There is no separate cleanup. Back up your database first if you want to restore it later. Set `SEED_DB` to use a separate PGlite directory.
