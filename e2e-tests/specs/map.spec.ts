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
