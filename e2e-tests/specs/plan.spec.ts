import { plans } from '../activities.ts';
import { test, expect } from '../fixtures.ts';

test('new plan starts without waypoints', async ({ page, open, capture }) => {
  await open('plan');
  await expect(page.locator('#plan-title')).toBeVisible();
  await expect(page.locator('app-plan canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('app-waypoint-badge')).toHaveCount(0);
  await page.locator('app-plan .maplibregl-ctrl-zoom-in').click();
  await page.locator('app-plan .maplibregl-ctrl-zoom-in').click();
  await page.locator('app-plan .maplibregl-ctrl-zoom-in').click();
  await capture('plan-plan');
});

test('saved tour opens in the planner', async ({ page, open, capture }) => {
  await open('activities/planned');
  await page.getByRole('link', { name: 'Würzburg Tour' }).click();
  await expect(page.getByRole('heading', { name: 'Würzburg Tour' })).toBeVisible();
  await expect(page.locator('app-waypoint-badge')).toHaveCount(10);
  await capture('plan-saved-plan');
});

test('Electron blocks both Valhalla operations locally', async ({ page }) => {
  const start = { lon: 9.73, lat: 52.37 };
  const end = { lon: 9.85, lat: 52.4 };
  await expect(page.evaluate(([a, b]) => window.desktopApi.planning.route('pedestrian', [a, b]), [start, end])).rejects.toThrow('Valhalla disabled in E2E');
  await expect(page.evaluate(([a, b]) => window.desktopApi.planning.drive(a, b, { avoidHighways: false, avoidFerries: false, avoidTolls: false }), [start, end])).rejects.toThrow(
    'Valhalla disabled in E2E',
  );
});

test('profile changes keep the saved route and its ferry warning intact', async ({ page, open }) => {
  const plan = structuredClone(plans[0].plan);
  plan.segments[0].ferryRanges = [[0, 1]];
  const id = await page.evaluate((plan) => window.desktopApi.planning.save('Ferry test', plan), plan);
  await open('activities/planned');
  await page.getByRole('link', { name: 'Ferry test' }).click();
  const profiles = page.locator('[aria-labelledby="plan-title"] button');
  await expect(profiles).toHaveCount(4);
  const warning = page.getByText('Route includes a ferry crossing');
  await expect(warning).toBeVisible();
  const count = await page.locator('app-waypoint-badge').count();
  for (const button of await profiles.all()) {
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('app-waypoint-badge')).toHaveCount(count);
    await expect(warning).toBeVisible();
  }
  await page.evaluate((id) => window.desktopApi.planning.delete(id), id);
});

test('route preferences persist independently of driving preferences', async ({ page, open }) => {
  await open('settings/routing');
  const before = await page.evaluate(() => window.desktopApi.settings.list());
  for (const option of ['avoidFerries', 'avoidSteps']) {
    await page.locator('label[for="' + option + '"]').click();
    await expect.poll(() => page.evaluate(() => window.desktopApi.settings.list())).toMatchObject({ routePreferences: { [option]: true } });
  }
  await open('settings/routing');
  const after = await page.evaluate(() => window.desktopApi.settings.list());
  expect(after.routePreferences).toEqual({ avoidFerries: true, avoidSteps: true });
  expect(after.drivePreferences).toEqual(before.drivePreferences);
  await page.evaluate((preferences) => window.desktopApi.settings.saveRoutePreferences(preferences), before.routePreferences);
});
