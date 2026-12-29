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
  for (const id of ['app-language', 'app-theme', 'map-theme']) await expect(page.locator('#' + id)).toBeEnabled();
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
  await expect(page.locator('#drive-options')).toBeVisible();
  await capture('settings-home-point');
});

test('hillshade preferences persist independently of 3D', async ({ page, open }) => {
  await open('settings/appearance');
  const strength = page.getByRole('slider');
  await expect(strength).toHaveAttribute('aria-valuenow', '30');
  for (const value of [15, 30, 45, 60, 75]) {
    await strength.press(value === 15 ? 'Home' : 'ArrowRight');
    await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).hillshade.strength)).toBe(value);
    await expect(strength).toBeEnabled();
  }
  await strength.press('ArrowRight');
  await expect(strength).toHaveAttribute('aria-valuenow', '75');
  await page.locator('label[for="hillshade"]').click();
  await expect(strength).toHaveCount(0);
  await open('');
  await expect(page.getByRole('button', { name: '3D', exact: true })).toBeVisible();
  await expect(page.locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(0);
  await open('settings/appearance');
  await page.locator('label[for="hillshade"]').click();
  await expect(strength).toHaveAttribute('aria-valuenow', '75');
});

test('contours work without hillshade or 3D', async ({ page, open }) => {
  const previous = await page.evaluate(() => window.desktopApi.settings.list());
  try {
    await page.evaluate(() => window.desktopApi.settings.saveHillshade({ enabled: false, strength: 30 }));
    await open('settings/appearance');
    const toggle = page.locator('label[for="contours"]');
    await toggle.click();
    await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).contours)).toBe(true);
    await open('');
    const attribution = page.locator('a[href="https://mapterhorn.com/attribution/"]');
    await expect(attribution).toHaveCount(1);
    await expect(page.getByRole('button', { name: '3D', exact: true })).toBeVisible();
    await open('settings/appearance');
    await toggle.click();
    await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).contours)).toBe(false);
    await open('');
    await expect(page.getByRole('button', { name: '3D', exact: true })).toBeVisible();
    await expect(attribution).toHaveCount(0);
  } finally {
    await page.evaluate(async ({ contours, hillshade }) => {
      await window.desktopApi.settings.saveContours(contours);
      await window.desktopApi.settings.saveHillshade(hillshade);
    }, previous);
  }
});
