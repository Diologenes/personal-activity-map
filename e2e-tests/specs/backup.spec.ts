import AdmZip from 'adm-zip';
import { test as base, expect } from '../fixtures.ts';

const test = base.extend<{ backupPath: string }>({
  backupPath: async ({ desktop }, use, testInfo) => {
    const path = testInfo.outputPath('activities.waypoints');
    const reset = await desktop.app.evaluateHandle(({ dialog }, path) => {
      const { showSaveDialog, showOpenDialog } = dialog;
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
      return () => Object.assign(dialog, { showSaveDialog, showOpenDialog });
    }, path);
    try {
      await use(path);
    } finally {
      await reset.evaluate((reset) => {
        reset();
      });
      await reset.dispose();
    }
  },
});

test('should restore missing activities without replacing existing ones', async ({ page, backupPath: path, open }) => {
  await open('settings/local-files');
  const create = page.getByRole('button', { name: 'Create backup' });
  const restore = page.getByRole('button', { name: 'Restore backup' });
  const planned = page.getByLabel('Planned activities');
  const completed = page.getByLabel('Completed activities');
  await planned.uncheck();
  await completed.uncheck();
  await expect(create).toBeDisabled();
  await planned.check();
  await completed.check();
  await create.click();
  await expect(page.getByText('Backup created.', { exact: true })).toBeVisible();

  const archive = new AdmZip(path);
  const manifest = JSON.parse(archive.readAsText('manifest.json'));
  const changeVersion = (changes: object) => {
    archive.updateFile('manifest.json', Buffer.from(JSON.stringify({ ...manifest, ...changes })));
    archive.writeZip(path);
  };
  changeVersion({ formatVersion: 99 });
  await restore.click();
  await expect(page.getByRole('alert').getByText('Incompatible backup format')).toBeVisible();

  const before = await page.evaluate(async () => {
    const { planning, completedActivities } = window.desktopApi;
    const [activity] = await completedActivities.list();
    const [plan] = (await planning.list(1)).items;
    const route = await completedActivities.getRoute(activity.id);
    const saved = await planning.get(plan.id);
    await planning.delete(plan.id);
    await completedActivities.delete(activity.id);
    return { saved, route, id: activity.id };
  });
  changeVersion({ appVersion: '0.0.1' });
  await restore.click();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.evaluate((id) => window.desktopApi.planning.get(id), before.saved!.id)).resolves.toBeNull();
  await restore.click();
  await page.getByRole('button', { name: 'Restore anyway' }).click();
  await expect(page.getByText(/Restored 2 activities/)).toBeVisible();
  await expect(page.evaluate((id) => window.desktopApi.planning.get(id), before.saved!.id)).resolves.toEqual(before.saved);
  await expect(page.evaluate((id) => window.desktopApi.completedActivities.getRoute(id), before.id)).resolves.toEqual(before.route);
  changeVersion({});
  await restore.click();
  await expect(page.getByText(/Restored 0 activities/)).toBeVisible();
});

test('should roll back a restore when a later activity is invalid', async ({ page, open, backupPath }) => {
  await open('settings/local-files');
  await page.getByLabel('Completed activities').uncheck();
  await page.getByRole('button', { name: 'Create backup' }).click();
  await expect(page.getByText('Backup created.', { exact: true })).toBeVisible();
  const archive = new AdmZip(backupPath);
  const manifest = JSON.parse(archive.readAsText('manifest.json'));
  expect(manifest.activities.completed).toBe(0);
  const plans = archive.getEntries().filter((entry) => entry.entryName.startsWith('planned/'));
  const first = JSON.parse(archive.readAsText(plans[0]));
  const newId = '00000000-0000-4000-8000-000000000000';
  archive.deleteFile(plans[0]);
  archive.addFile(`planned/${newId}.json`, Buffer.from(JSON.stringify({ ...first, id: newId })));
  archive.deleteFile(plans[1]);
  archive.addFile('planned/ffffffff-ffff-4fff-8fff-ffffffffffff.json', Buffer.from('{}'));
  archive.writeZip(backupPath);
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await expect(page.getByText(/Could not restore the backup/)).toBeVisible();
  await expect(page.evaluate((id) => window.desktopApi.planning.get(id), newId)).resolves.toBeNull();
});

test('should keep the header idle while choosing a backup file', async ({ desktop, page, open }) => {
  await open('settings/local-files');
  const dialogs = await desktop.app.evaluateHandle(({ dialog }) => {
    const { showSaveDialog, showOpenDialog } = dialog;
    let cancel: (() => void) | undefined;
    dialog.showSaveDialog = () =>
      new Promise((resolve) => {
        cancel = () => resolve({ canceled: true, filePath: '' });
      });
    dialog.showOpenDialog = () =>
      new Promise((resolve) => {
        cancel = () => resolve({ canceled: true, filePaths: [] });
      });
    return {
      isOpen: () => !!cancel,
      cancel: () => {
        cancel?.();
        cancel = undefined;
      },
      reset: () => {
        cancel?.();
        Object.assign(dialog, { showSaveDialog, showOpenDialog });
      },
    };
  });
  try {
    for (const name of ['Create backup', 'Restore backup']) {
      await page.getByRole('button', { name }).click();
      await expect.poll(() => dialogs.evaluate((d) => d.isOpen())).toBe(true);
      await expect(page.getByRole('progressbar', { name: 'Loading' })).toHaveCount(0);
      await dialogs.evaluate((d) => d.cancel());
    }
  } finally {
    await dialogs.evaluate((d) => d.reset());
    await dialogs.dispose();
  }
});
