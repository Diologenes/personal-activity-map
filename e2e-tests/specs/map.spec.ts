import { test, expect } from '../fixtures.ts';

test('should offer imported activities on the map', async ({ page, open, capture, activityCount }) => {
  await open('');
  await expect(page.getByTestId('map').getByRole('region', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByTestId('map').locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(1);
  const filter = page.getByLabel('Activity', { exact: true });
  await filter.click();
  await expect(page.getByRole('option')).toHaveCount(activityCount);
  await page.keyboard.press('Escape');
  await capture('map-map');
});
