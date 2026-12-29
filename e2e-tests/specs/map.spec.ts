import { test, expect } from '../fixtures.ts';

test('map offers imported activities', async ({ page, open, capture, activityCount }) => {
  await open('');
  await expect(page.locator('app-map canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('app-map a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(1);
  const filter = page.locator('#activity-id');
  await filter.click();
  await expect(page.getByRole('option')).toHaveCount(activityCount);
  await page.keyboard.press('Escape');
  await capture('map-map');
});
