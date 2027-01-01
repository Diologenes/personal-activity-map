# End-to-end tests with Playwright and Electron

Playwright launches the desktop app in a temporary profile, interacts with the Electron window, checks the visible UI and captures screenshots. Your personal activities and settings stay untouched.

## Quick start

Run all commands from the **project root**. See the [project README](../README.md) for supported Node.js versions.

```sh
npm install
npm run e2e
```

After installation, run `npm run e2e` whenever you want to test the app. The suite builds and launches the app automatically. You can skip `npm start` and `npm run db:seed`. Electron includes Chromium, and the tests run without a Garmin account.

| Task                                            | Command                                 |
| ----------------------------------------------- | --------------------------------------- |
| Run all tests and capture screenshots           | `npm run e2e`                           |
| Run only the light theme                        | `npm run e2e -- --project=light`        |
| Run only the dark theme                         | `npm run e2e -- --project=dark`         |
| List tests without launching Electron           | `npm run e2e -- --list`                 |
| Run only the route planner tests                | `npm run e2e -- plan.spec.ts`           |
| Select a test by title                          | `npm run e2e -- -g "open a saved tour"` |
| Open Playwright UI Mode in your default browser | `npm run e2e -- --ui-port=9323`         |
| Open Playwright UI Mode in a separate window    | `npm run e2e:ui`                        |
| Check TypeScript across the app and tests       | `npm run typecheck`                     |

In UI Mode, select a test in the sidebar and click ▶ to run it. Playwright displays the test steps while the app runs in a separate Electron window. If Playwright asks for a browser to open its own UI window, run `npx playwright install chromium --no-shell` or use `--ui-port=9323` to open your default browser. You can skip Firefox and WebKit.

## Tests and screenshots

The same tests run in two Playwright projects, each with a separate Electron profile. The dark project uses the app default. The light project saves the light app theme before the first test. Each call to `open` checks the active theme after reloading. Tests that change the map theme, hillshade or contour lines restore the previous settings after each test.

Dark screenshots go to `out/screenshots/` and light screenshots to `out/screenshots/light/`.

| File                                           | Coverage                                                          | PNG files per theme                                                                                      |
| ---------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [activities.spec.ts](specs/activities.spec.ts) | Completed activities, pagination, route details and planned tours | `activities-activities.png`, `activities-details.png`, `activities-planned.png`                          |
| [map.spec.ts](specs/map.spec.ts)               | Map overview and activity selection                               | `map-map.png`                                                                                            |
| [map-style.spec.ts](specs/map-style.spec.ts)   | Map styles, hillshade and contour lines across map and planner    | No screenshots                                                                                           |
| [plan.spec.ts](specs/plan.spec.ts)             | New plan and saved tour                                           | `plan-plan.png`, `plan-saved-plan.png`                                                                   |
| [settings.spec.ts](specs/settings.spec.ts)     | General, appearance, local files and home point                   | `settings-general.png`, `settings-appearance.png`, `settings-local-files.png`, `settings-home-point.png` |

On macOS, run `open out/screenshots` to open the folder in Finder. Each call to `capture(name)` replaces the PNG with that name and attaches a copy to the test result. Playwright stores test results in `out/test-results/`. Older PNGs can remain in the screenshot folder if you run only part of the suite or a test fails before capturing its screenshot.

## Visual regression tests

Each `capture(name)` first saves the unmasked README image in `out/screenshots/`. It then calls `expect(page).toHaveScreenshot()` with the same filename. Only the comparison uses [snapshot.css](snapshot.css) to hide transient tooltips, MapLibre canvases, markers, popups, planned activity update times and the release number. The general settings test checks the release number against `package.json`. Controls, sidebars and elevation profiles remain visible. Map backgrounds require internet access for the README images.

Playwright stores baselines in `e2e-tests/snapshots/<platform>/<theme>/`. The theme folder matches the Playwright project name, currently `dark` or `light`. The initial baselines are for macOS (`darwin`). A normal run fails on missing or different images. Inspect the expected, actual and diff images in `out/test-results/` before accepting a change.

- Update only light baselines with `npm run e2e -- --project=light --update-snapshots`.
- Update one spec with `npm run e2e -- plan.spec.ts --update-snapshots`.
- Generate or refresh all baselines for the current platform with `npm run e2e -- --update-snapshots`.

Review the changed PNGs and commit the intended baselines with the UI changes. Run `npm run e2e` again without the update flag to verify them.

## Valhalla isolation

The E2E build replaces the Valhalla client in Electron's main process. Both route calculation and driving directions reject locally with `Valhalla disabled in E2E`. The build stops before launching Electron if the replacement is missing or the real endpoint appears in the main bundle. The regression test in [plan.spec.ts](specs/plan.spec.ts) exercises both IPC calls without taking a screenshot.

Saved tours use the coordinates in `plans.jsonl`. For tests that need a successful routing response, provide local fixture data in the E2E replacement. Playwright's page-level request interception does not cover the main process. Map tiles and remote configuration still use the network.

## Test lifecycle and isolation

The [Playwright configuration](../playwright.config.ts) looks for tests in `e2e-tests/specs/` and runs them with one worker. The [fixtures](fixtures.ts) manage the following steps.

1. **Build** – The `desktop` worker fixture creates a temporary directory under `out/screenshots/run-…`. Vite builds the renderer, main process and preload script there.
2. **Database setup** – The fixture opens a new PGlite database, applies the project migrations, inserts 171 activities through `insertNewActivities` and closes the connection before launching Electron. This skips file parsing and Garmin authentication.
3. **Electron startup** – Playwright passes the temporary path to [app.cjs](app.cjs) through `E2E_DIRECTORY`. This CommonJS entry point sets `appData` before loading the built main process, which derives `userData` and `sessionData` from it. Modules that resolve paths at import time therefore use the test profile too.
4. **Route planning** – In the first window, the fixture enables planning through `window.desktopApi.settings` and saves nine tours through `window.desktopApi.planning.save`.
5. **Individual tests** – Each test calls `open` to reload the renderer on the requested route. For example, `open('activities/planned')` sets the URL hash to `#/activities/planned` before reloading. The test then uses `expect` to wait for the expected content.
6. **Screenshots** – If the page contains a MapLibre canvas, `capture` waits for network activity to settle. It then waits for fonts to load and captures the visible 1440 × 900 viewport with animations disabled.
7. **Cleanup** – When the worker finishes, the fixture closes Electron and removes the temporary directory, including the build and database. The screenshots remain available.

**Tests in the same worker share a profile and database.** Reloading the renderer leaves saved changes in place. If a test deletes activities or changes settings, restore the original state even if the test fails, for example in a `finally` block.

## Test data

[routes.jsonl](routes.jsonl) contains 165 rides and six walks. Each line stores an activity type and one or more GPS legs. Coordinates use `[longitude, latitude]` order. Separate legs prevent the map from drawing lines across gaps.

The tracks come from simplified GPS recordings. Points near the original start and finish were removed, each track was shifted by roughly 40–100 metres and individual points were slightly perturbed. **The geography can still be recognizable.** Review the tracks and screenshots before publishing them.

[activities.ts](activities.ts) generates activity names and dates throughout 2026 to keep the visual baselines stable. It calculates distance along each leg with Turf and simulates speed, duration, heart rate, calories and elevation. The fixtures contain no original timestamps, device identifiers or recorded health measurements. The tests read the files in this directory and never query your personal database.

The activity list test checks each page against the fixture count. With 171 activities, the three pages contain 60, 60 and 51 cards.

[plans.jsonl](plans.jsonl) contains nine named plans in the format accepted by the desktop API. The saved planner screenshot uses the supplied Würzburg Tour with ten waypoints, a return leg and elevation samples. The other eight tours use paths from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via Overpass. Those eight routes are available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The tours have not been verified for navigation.

## Adding a test

Create a file ending in `.spec.ts` under [specs/](specs/). Import `test` and `expect` from the local fixtures so that `page` points to the Electron window. This example checks that opening settings redirects to the general settings page.

```ts
import { test, expect } from '../fixtures.ts';

test('settings redirect to the general page', async ({ page, open, capture }) => {
  await open('settings');
  await expect(page).toHaveURL(/settings\/general$/);
  await expect(page.locator('#garmin-api-key')).toBeVisible();
  await capture('settings-redirect');
});
```

Choose a unique name for each screenshot. Run `npm run e2e -- --list` to check that Playwright discovers the new test, then run it with `npm run e2e -- -g "settings redirect"`.
