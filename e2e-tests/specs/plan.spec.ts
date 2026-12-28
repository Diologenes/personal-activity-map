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
