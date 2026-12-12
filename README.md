# Personal Activity Map

Personal Activity Map brings your Garmin Connect activities and local FIT files together in one desktop app. See where you've been on a map of your GPS tracks and compare your distance and activity time across years.

[Downloads and installation instructions for macOS (Apple Silicon) and Windows (x64)](https://github.com/Diologenes/personal-activity-map/releases)

## Explore your activities

### Map

Show all your GPS routes at once, filter them by year, or pick a single activity. The map summarizes the distance and duration of the routes on screen. Switch between the **Default** and **Dark** themes and adjust **Line width** to make dense routes easier to read.

![Map showing GPS routes from all years in the default theme](documentation/images/map-1.png)

![Dark map showing routes from all years, with a summary of their count, distance, and duration](documentation/images/map-2.png)

Select an activity to see its distance, duration, location, and date. When elevation data is available, hover over the elevation profile to see the corresponding position on the route.

![Detail view](documentation/images/map-3.png)

### Activities and yearly statistics

Browse your activity list and see how many activities you recorded each year, how far you went, and how much time you spent. The yearly overview includes averages, your longest activities by distance and duration, and a chart of distance by month.

Use **Hide activity** to leave an activity in your list while excluding it from the map and statistics. You can show it again or delete its local copy. Activities without a GPS track still appear in the list.

![Activities page showing yearly totals, averages, longest activities, a monthly distance chart, and the activity list](documentation/images/stats-1.png)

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

The app uses Electron Forge and Vite, with Angular for the interface, Leaflet and MapLibre for the map, and SQLite for local storage.

| Command               | Purpose                                                       |
| --------------------- | ------------------------------------------------------------- |
| `npm run typecheck`   | Check TypeScript and Angular templates.                       |
| `npm run lint`        | Check code and formatting.                                    |
| `npm run lint:fix`    | Apply lint and formatting fixes.                              |
| `npm run db:generate` | Generate a migration after changing the SQLite schema.        |
| `npm run package`     | Package the Electron app.                                     |
| `npm run make`        | Build distributables using the project's Forge configuration. |
