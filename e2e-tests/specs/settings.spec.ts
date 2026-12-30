import { test, expect } from '../fixtures.ts';

test('settings default to Garmin Connect with an empty API key', async ({ page, open, capture }) => {
  await open('settings');
  await expect(page).toHaveURL(/settings\/general$/);
  await expect(page.locator('app-general')).toContainText('Garmin Connect');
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

test('routing selection persists and displays provider-specific instructions', async ({ page, open }) => {
  await open('settings/routing');
  const select = page.locator('#routing-provider');
  const key = page.locator('#routing-key');
  const choose = async (name: string) => {
    await select.click();
    await page.getByRole('option', { name, exact: true }).click();
    await expect(select).toHaveText(name);
    await expect(select).toBeEnabled();
  };
  await expect(page.locator('app-routing-settings')).toContainText('Fair use');
  await choose('overpass.ch');
  await expect(key).toHaveAttribute('type', 'password');
  await expect(page.locator('app-routing-settings a')).toHaveAttribute('href', 'https://overpass.ch/signup');
  await key.fill('unsaved-key');
  await choose('Transitland');
  await expect(key).toHaveValue('');
  await expect(page.locator('app-routing-settings')).toContainText('Explorer');
  await choose('No routing');
  await expect(key).toHaveCount(0);
  await open('settings/routing');
  await expect(select).toHaveText('No routing');
  await expect(page.locator('nav a[href$="/routing"] .text-alert-destructive')).toBeVisible();
  await page.locator('a[href$="/home-point"]').click();
  await expect(page.locator('app-home-point')).toContainText('Enable route planning first');
  await expect(page.locator('#drive-options')).toHaveCount(0);
  await page.locator('app-home-point a[href$="/routing"]').click();
  await choose('Valhalla Community Server');
  await expect(page.locator('nav a[href$="/routing"] .text-success')).toBeVisible();
});
