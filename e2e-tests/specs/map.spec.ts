import { test, expect } from '../fixtures.ts';

test('map offers imported activities', async ({ page, open, capture, activityCount }) => {
  await open('');
  await expect(page.locator('app-map canvas.maplibregl-canvas')).toBeVisible();
  const filter = page.locator('#activity-id');
  await filter.click();
  await expect(page.getByRole('option')).toHaveCount(activityCount);
  await page.keyboard.press('Escape');
  await capture('map-map');
});

test('terrain switches between 3D and 2D', async ({ page, open }) => {
  await open('');
  const map = page.locator('app-map');
  const terrain = map.getByRole('button', { name: '3D', exact: true });
  await expect(map.locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(1);
  await terrain.click();
  await map.getByRole('button', { name: '2D', exact: true }).click();
  await expect(terrain).toBeVisible();
});
