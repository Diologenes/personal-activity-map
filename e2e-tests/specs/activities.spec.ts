import { test, expect } from '../fixtures.ts';

test('completed activities paginate correctly', async ({ page, open, capture, activityCount }) => {
  await open('activities');
  await expect(page.getByRole('article')).toHaveCount(Math.min(60, activityCount));
  await expect(page.getByRole('article').getByRole('link').first()).toBeVisible();
  await capture('activities-activities');
  for (let offset = 60; offset < activityCount; offset += 60) {
    await page.getByRole('button', { name: String(offset / 60 + 1), exact: true }).click();
    await expect(page.getByRole('article')).toHaveCount(Math.min(60, activityCount - offset));
  }
});

test('completed activity opens its route details', async ({ page, open, capture }) => {
  await open('activities');
  await page.getByRole('article').getByRole('link').first().click();
  await expect(page).toHaveURL(/activity=\d+/);
  await expect(page.getByRole('dialog').getByRole('region', { name: 'Map', exact: true })).toBeVisible();
  await capture('activities-details');
});

test('planned activities list saved tours', async ({ page, open, capture }) => {
  await open('activities/planned');
  await expect(page.getByRole('article')).toHaveCount(9);
  await expect(page.getByRole('link', { name: 'Hannover Tour' })).toBeVisible();
  await capture('activities-planned');
});
