import { test, expect } from '../fixtures.ts';

test('settings default to general with an empty API key', async ({ page, open, capture }) => {
  await open('settings');
  await expect(page).toHaveURL(/settings\/general$/);
  const key = page.locator('#garmin-api-key');
  await expect(key).toHaveAttribute('type', 'password');
  await expect(key).toHaveValue('');
  await capture('settings-general');
});

test('appearance offers language and theme choices', async ({ page, open, capture }) => {
  await open('settings/appearance');
  for (const id of ['app-language', 'app-theme']) await expect(page.locator('#' + id)).toBeEnabled();
  await expect(page.locator('#hillshade')).toHaveCount(0);
  await capture('settings-appearance');
  await page.locator('#app-theme').click();
  await expect(page.getByRole('option')).toHaveCount(2);
  await page.keyboard.press('Escape');
});

test('local files offers the data folder action', async ({ page, open, capture }) => {
  await open('settings/local-files');
  await expect(page.locator('app-local-files').getByRole('button')).toBeEnabled();
  await capture('settings-local-files');
});

test('home point displays a map and drive preferences', async ({ page, open, capture }) => {
  await open('settings/home-point');
  await expect(page.locator('app-home-point canvas.maplibregl-canvas')).toBeVisible();
  await expect(page.locator('app-map-style-control')).toHaveCount(0);
  await expect(page.locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(0);
  await expect(page.locator('#drive-options')).toBeVisible();
  await capture('settings-home-point');
});
