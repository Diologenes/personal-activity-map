# Personal Activity Map

[![Latest release](https://img.shields.io/github/v/release/Diologenes/personal-activity-map?style=flat)](https://github.com/Diologenes/personal-activity-map/releases/latest)
[![Total downloads](https://img.shields.io/github/downloads/Diologenes/personal-activity-map/total?style=flat)](https://github.com/Diologenes/personal-activity-map/releases)

[![Angular](https://img.shields.io/badge/Angular-DD0031?style=flat&logo=angular&logoColor=white)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Electron](https://img.shields.io/badge/Electron-47848F?style=flat&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![MapLibre](https://img.shields.io/badge/MapLibre-396CB2?style=flat&logo=maplibre&logoColor=white)](https://maplibre.org/)
[![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=flat&logo=openstreetmap&logoColor=white)](https://www.openstreetmap.org/)

Personal Activity Map brings your Garmin Connect activities and local FIT files together in one desktop app. See where you've been on a map of your GPS tracks and compare your distance and activity time across years.

[Downloads and installation instructions for macOS (Apple Silicon) and Windows (x64)](https://github.com/Diologenes/personal-activity-map/releases)

## Explore your activities

### Map

Explore all your GPS tracks on one map or filter by year and activity. The summary shows the number of selected routes, their total distance, and the time you spent on them.

[![Default map showing routes around Hanover and the Deister hills](docs/images/map-1-monitor.png)](docs/images/map-1.png)

Zoom in to see how your routes connect. Use **Line width** to distinguish overlapping tracks. You can switch between the **Default** and **Dark** maps under **Settings → Appearance**.

[![Dark map with yellow routes around Lake Maschsee and southern Hanover](docs/images/map-2-monitor.png)](docs/images/map-2.png)

### Activity details and elevation profile

Click a route on the map or an activity name in the list to open the original GPS track. The overview simplifies tracks with a 10-meter tolerance. The detail view uses the full route and marks the start with **A** and the finish with **B**.

Hover over the elevation profile to follow your position on the map. The tooltip shows elapsed time, distance, elevation, speed, and heart rate at that point. A dash indicates a missing measurement.

[![Elevation profile for a ride near Bodenwerder with a map tooltip showing speed and heart rate at the selected point](docs/images/map-3-monitor.png)](docs/images/map-3.png)

Turn on **Unique sections** to see which stretches you covered only on this activity. The app highlights them in pink and shows their share of the route. It compares both directions against all other activities, including hidden ones. Paths within 25 meters of each other can count as the same route.

[![Dark detail map with 55% of the route highlighted in pink as unique sections](docs/images/map-4-monitor.png)](docs/images/map-4.png)

### Activities and yearly statistics

Use the arrows beside the year to compare yearly totals, averages, and your longest activities. The monthly chart shows how your distance varied over the year.

Each activity card shows distance, duration, average speed, elevation gain, average and maximum heart rate, and calories when available. The footer identifies the recording device and import source. Activities without GPS tracks still appear in the list.

[![Yearly statistics and monthly distance chart above three activity cards showing distance, speed, elevation gain, and heart rate](docs/images/stats-1-monitor.png)](docs/images/stats-1.png)

Select **Hide** to exclude an activity from the map and statistics while keeping it in the list. You can show it again later or delete its local copy.

## Run the app

To run the desktop app from the source code, you need Node.js 22.22.3 or later in the 22.x series, 24.15.0 or later in the 24.x series, or 26 or newer. Run these commands from the project folder.

```sh
npm install
npm start
```

## Import your activities

- **Garmin Connect.** While signed in to Garmin Connect in your browser, create a personal API key. Save it in **Settings** in the desktop app, then open **Activities** and select **Import Garmin activities**. Use the same button whenever you want to import new activities. [Personal API key settings in Garmin Connect](https://connect.garmin.com/app/settings/personalApiToken)
- **Local FIT files.** In **Activities**, open the three-dot menu beside **Import Garmin activities** and choose **Import from .fit / .fit.gz file**. Select one or more `.fit` or `.fit.gz` files. You can import local files without a Garmin account or API key. The app reports how many files it imported, skipped as duplicates, or failed to import.

## Where your data is stored

The app keeps imported activities, GPS tracks, and Garmin downloads on this device. An internet connection is needed to import from Garmin Connect and load the OpenStreetMap basemap from OpenFreeMap.

To open the folder from the app, go to **Settings → Local data → Open data folder**. You can also find `PersonalActivityMap/LocalAppData` inside the application data folder for your system.

| Platform | Application data folder                  |
| -------- | ---------------------------------------- |
| macOS    | `~/Library/Application Support`          |
| Windows  | `%APPDATA%`                              |
| Linux    | `~/.config` or `$XDG_CONFIG_HOME` if set |

The folder contains `db.sqlite` for activities and routes, `garmin-downloads/` for downloaded Garmin archives, and `settings.json` for the Garmin API key, which is stored in plain text.

Use **Activities → three-dot menu → Delete local data** to remove all imported activities and downloaded Garmin files from this device.

## Development

The app uses Electron Forge and Vite, with Angular for the interface, MapLibre GL JS for the map, and SQLite for local storage.

| Command               | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `npm run typecheck`   | Check TypeScript and Angular templates.                       |
| `npm run lint`        | Check code and formatting.                                    |
| `npm run lint:fix`    | Apply lint and formatting fixes.                              |
| `npm run db:generate` | Generate a migration after changing the SQLite schema.        |
| `npm run package`     | Package the Electron app.                                     |
| `npm run make`        | Build distributables using the project's Forge configuration. |

### Load-test the map

Start the app at least once with `npm start` so it creates the SQLite database (`db.sqlite`) on disk. Quit the app before seeding.

Run `npm run db:seed` to append 1,000 random runs or `npm run db:seed -- 5000` to append 5,000. Restart with `npm start` and select all years.

Each run adds activities to the existing database, even if the activities table is empty. There is no separate cleanup. Back up your database first if you want to restore it later. Set `SEED_DB` to target another initialized SQLite file.
