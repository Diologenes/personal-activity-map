import manifest from '../../package.json' with { type: 'json' };
import { test, expect } from '../fixtures.ts';

test('should default to Garmin Connect with an empty API key', async ({ page, open, capture }) => {
  await open('settings');
  await expect(page).toHaveURL(/settings\/general$/);
  await expect(page.getByRole('heading', { name: 'Garmin Connect' })).toBeVisible();
  const key = page.getByLabel('Garmin Connect Personal API Key');
  await expect(key).toHaveAttribute('type', 'password');
  await expect(key).toHaveValue('');
  await expect(page.getByTestId('app-version')).toHaveText(manifest.version);
  await capture('settings-general');
});

test('should offer language and theme choices in appearance settings', async ({ page, open, capture }) => {
  await open('settings/appearance');
  for (const label of ['Language', 'Theme']) await expect(page.getByLabel(label, { exact: true })).toBeEnabled();
  await expect(page.getByRole('switch', { name: 'Hillshade', exact: true, includeHidden: true })).toHaveCount(0);
  await capture('settings-appearance');
  await page.getByLabel('Theme', { exact: true }).click();
  await expect(page.getByRole('option')).toHaveCount(2);
  await page.keyboard.press('Escape');
});

test('should offer the data folder action in local files', async ({ page, open, capture }) => {
  await open('settings/local-files');
  await expect(page.getByRole('button', { name: 'Open data folder' })).toBeEnabled();
  await capture('settings-local-files');
});

test('should display a map and drive preferences in HomePoint settings', async ({ page, open, capture }) => {
  await open('settings/home-point');
  await expect(page.getByRole('region', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Map theme', exact: true, includeHidden: true })).toHaveCount(0);
  await expect(page.locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Drive to start' })).toBeVisible();
  await capture('settings-home-point');
});

test('should persist the routing selection and display provider-specific instructions', async ({ page, open }) => {
  await open('settings/routing');
  const select = page.getByLabel('Routing provider');
  const key = page.getByLabel(/^API key ·/);
  const choose = async (name: string) => {
    await select.click();
    await page.getByRole('option', { name, exact: true }).click();
    await expect(select).toHaveText(name);
    await expect(select).toBeEnabled();
  };
  await expect(page.getByRole('heading', { name: 'Fair use' })).toBeVisible();
  await choose('overpass.ch');
  await expect(key).toHaveAttribute('type', 'password');
  await expect(page.getByRole('link', { name: 'overpass.ch' })).toHaveAttribute('href', 'https://overpass.ch/signup');
  await key.fill('unsaved-key');
  await choose('Transitland');
  await expect(key).toHaveValue('');
  await expect(page.getByRole('alert').getByText('Explorer')).toBeVisible();
  await choose('No routing');
  await expect(key).toHaveCount(0);
  await open('settings/routing');
  await expect(select).toHaveText('No routing');
  const status = page.getByRole('navigation', { name: 'Settings' }).getByRole('link', { name: 'Route planning' }).getByTestId('settings-status');
  await expect(status).toBeVisible();
  await expect(status).toContainClass('text-alert-destructive');
  await page.getByRole('link', { name: 'HomePoint & Drive' }).click();
  await expect(page.getByRole('alert')).toContainText('Enable route planning first');
  await expect(page.getByRole('heading', { name: 'Drive to start' })).toHaveCount(0);
  await page.getByRole('alert').getByRole('link', { name: 'Route planning' }).click();
  await choose('Valhalla Community Server');
  await expect(status).toBeVisible();
  await expect(status).toContainClass('text-success');
});
