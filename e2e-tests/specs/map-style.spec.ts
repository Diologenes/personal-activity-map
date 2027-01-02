import type { Locator } from 'playwright/test';
import { test as base, expect } from '../fixtures.ts';

// Restore map preferences after each test in the shared Electron profile.
const test = base.extend<{ trigger: Locator; panel: Locator }>({
  trigger: async ({ page }, use) => use(page.getByRole('button', { name: 'Map theme', exact: true })),
  panel: async ({ page }, use) => use(page.getByRole('region', { name: 'Map theme', exact: true })),
  page: async ({ page }, use) => {
    const previous = await page.evaluate(async () => {
      const { contours, hillshade, mapTheme, mapMarkers } = await window.desktopApi.settings.list();
      return { contours, hillshade, mapTheme, mapMarkers };
    });
    try {
      await use(page);
    } finally {
      await page.evaluate(async ({ contours, hillshade, mapTheme, mapMarkers }) => {
        await window.desktopApi.settings.saveMapTheme(mapTheme);
        await window.desktopApi.settings.saveContours(contours);
        await window.desktopApi.settings.saveMapMarkers(mapMarkers);
        await window.desktopApi.settings.saveHillshade(hillshade);
      }, previous);
    }
  },
});

test('should share the map style between planner and editor and keep waypoints when switching styles', async ({ page, open, trigger, panel }) => {
  await open('plan');
  await trigger.click();
  await panel.getByRole('button', { name: 'Dark' }).click();
  await expect(page.getByTestId('plan')).toHaveAttribute('data-map-theme', 'dark');
  await open('activities/planned');
  await page.getByRole('link', { name: 'Würzburg Tour' }).click();
  await expect(page.getByTestId('waypoint')).toHaveCount(10);
  await expect(page.getByTestId('plan')).toHaveAttribute('data-map-theme', 'dark');
  await trigger.click();
  const buttonBounds = await trigger.boundingBox();
  const panelBounds = await panel.boundingBox();
  if (!buttonBounds || !panelBounds) throw new Error('Map style control is not visible');
  expect(panelBounds.x + panelBounds.width).toBeCloseTo(buttonBounds.x + buttonBounds.width);
  expect(panelBounds.y + panelBounds.height).toBeLessThan(buttonBounds.y);
  await panel.getByRole('button', { name: 'Satellite' }).click();
  await expect(page.getByTestId('plan')).toHaveAttribute('data-map-theme', 'satellite');
  await expect(page.getByTestId('waypoint')).toHaveCount(10);
  await page.getByRole('heading', { name: 'Würzburg Tour' }).click();
  await expect(panel).toBeHidden();
});

test('should retain hillshade strength when toggled off and on', async ({ page, open, trigger, panel }) => {
  await open('');
  await trigger.click();
  const strength = panel.getByRole('slider');
  await expect(strength).toHaveAttribute('aria-valuenow', '40');
  for (const value of [20, 40, 60, 80, 100]) {
    await strength.press(value === 20 ? 'Home' : 'ArrowRight');
    await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).hillshade.strength)).toBe(value);
    await expect(strength).toBeEnabled();
  }
  await strength.press('ArrowRight');
  await expect(strength).toHaveAttribute('aria-valuenow', '100');
  await panel.getByLabel('Hillshade', { exact: true }).click();
  await expect(strength).toHaveCount(0);
  await open('');
  await expect(page.getByTestId('map').getByRole('region', { name: 'Map', exact: true })).toBeVisible();
  await expect(page.locator('a[href="https://mapterhorn.com/attribution/"]')).toHaveCount(0);
  await trigger.click();
  await panel.getByLabel('Hillshade', { exact: true }).click();
  await expect(strength).toHaveAttribute('aria-valuenow', '100');
});

test('should show contour lines without hillshade', async ({ page, open, trigger, panel }) => {
  await page.evaluate(() => window.desktopApi.settings.saveHillshade({ enabled: false, strength: 40 }));
  await open('');
  await trigger.click();
  const toggle = panel.getByLabel('Contour lines');
  await toggle.click();
  await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).contours)).toBe(true);
  await open('');
  const attribution = page.locator('a[href="https://mapterhorn.com/attribution/"]');
  await expect(attribution).toHaveCount(1);
  await trigger.click();
  await toggle.click();
  await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).contours)).toBe(false);
  await open('');
  await expect(page.getByTestId('map').getByRole('region', { name: 'Map', exact: true })).toBeVisible();
  await expect(attribution).toHaveCount(0);
});

test('should retain satellite imagery after reload and remove it when switching back to light', async ({ page, open, trigger, panel }) => {
  await open('');
  await trigger.click();
  await expect(panel.getByRole('button')).toHaveCount(6);
  await panel.getByRole('button', { name: 'Satellite' }).click();
  await expect(page.getByTestId('map')).toHaveAttribute('data-map-theme', 'satellite');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).mapTheme)).toBe('satellite');

  await Promise.all([page.waitForRequest('https://tiles.mapterhorn.com/imagery/**/*.webp'), open('')]);
  await expect(page.getByTestId('map')).toHaveAttribute('data-map-theme', 'satellite');
  const imageryAttribution = page.getByRole('link', { name: 'Imagery sources (Mapterhorn)', includeHidden: true });
  await expect(imageryAttribution).toHaveCount(1);

  await trigger.click();
  await expect(panel.getByRole('button', { name: 'Satellite' })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'Light' }).click();
  await expect(page.getByTestId('map')).toHaveAttribute('data-map-theme', 'default');
  await expect(imageryAttribution).toHaveCount(0);
});

test('should persist marker settings independently across map views', async ({ page, open, trigger, panel }) => {
  await open('');
  await trigger.click();
  const labels = { peaks: 'Peaks / Saddles', pois: 'POIs', parking: 'Parking' };
  const markers = { peaks: true, pois: true, parking: true };
  for (const key of ['peaks', 'pois', 'parking'] as const) {
    const button = panel.getByRole('button', { name: labels[key] });
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await button.hover();
    const tooltip = page.getByRole('tooltip').filter({ hasText: labels[key] });
    await expect(tooltip).toBeVisible();
    // Visibility alone also passes when the native popover covers the tooltip.
    await expect
      .poll(() =>
        tooltip.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          const previous = element.style.pointerEvents;
          element.style.pointerEvents = 'auto';
          const top = document.elementFromPoint(x + width / 2, y + height / 2);
          element.style.pointerEvents = previous;
          return element.contains(top);
        }),
      )
      .toBe(true);
    await button.click();
    markers[key] = false;
    await expect.poll(() => page.evaluate(async () => (await window.desktopApi.settings.list()).mapMarkers)).toEqual(markers);
  }
  await open('plan');
  await trigger.click();
  await panel.getByRole('button', { name: 'Satellite' }).click();
  for (const name of Object.values(labels)) await expect(panel.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
});

test('should place Google Maps to the left of the layer button on the overview and planner', async ({ page, open, trigger }) => {
  for (const route of ['', 'plan']) {
    await open(route);
    const googleMaps = page.getByRole('button', { name: 'Open in Google Maps' });
    await expect(googleMaps).toBeVisible();
    const googleBounds = await googleMaps.boundingBox();
    const layerBounds = await trigger.boundingBox();
    if (!googleBounds || !layerBounds) throw new Error('Map controls are not visible');
    expect(googleBounds.x + googleBounds.width).toBeLessThan(layerBounds.x);
    expect(googleBounds.y).toBe(layerBounds.y);
    expect(googleBounds.height).toBe(layerBounds.height);
    await googleMaps.hover();
    await expect(page.getByRole('tooltip')).toHaveText('Open in Google Maps');
  }
});
