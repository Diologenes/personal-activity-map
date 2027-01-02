import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { _electron as electron, type ElectronApplication } from 'playwright';
import { build, normalizePath, type Plugin } from 'vite';
import { dataDirectories } from '../src/main/utils/data-directories.mts';
import { openDatabase } from '../src/main/db/open-database.mts';
import { insertNewCompletedActivities } from '../src/main/completed-activities/completed-activities.repository.mts';

import { completedActivities, plans } from './activities.ts';
import { test as base, expect, type Page } from 'playwright/test';
export { expect };

const output = resolve('out/screenshots');

// Replace the client before bundling. Playwright page routes cannot intercept main-process requests.
const blockValhalla: Plugin = {
  name: 'e2e-block-valhalla',
  enforce: 'pre',
  load(id) {
    if (normalizePath(id) === normalizePath(resolve('src/main/settings/remote-config.ts'))) {
      return `
        export const loadRemoteConfig = () => ({ enabled: true, valhallaDemoServer: true });
      `;
    }
    if (normalizePath(id) === normalizePath(resolve('src/main/valhalla/valhalla-client.ts'))) {
      return `
        export function getRoute() { throw new Error('Valhalla disabled in E2E'); }
        export const getDrive = getRoute;
      `;
    }
  },
  generateBundle(_, bundle) {
    if (!Object.values(bundle).some((chunk) => chunk.type === 'chunk' && chunk.code.includes('Valhalla disabled in E2E'))) {
      this.error('Missing Valhalla stub in the E2E main process.');
    }
    for (const chunk of Object.values(bundle)) {
      if (chunk.type === 'chunk' && chunk.code.includes('valhalla1.openstreetmap.de')) {
        this.error('The real Valhalla endpoint is present in the E2E build.');
      }
    }
  },
};

async function buildApp(directory: string) {
  await build({ configFile: 'vite.renderer.config.mts', base: './', logLevel: 'warn', build: { outDir: join(directory, 'renderer/main_window') } });
  for (const entry of ['main', 'preload']) {
    await build({
      configFile: 'vite.' + entry + '.config.mts',
      plugins: entry === 'main' ? [blockValhalla] : [],
      logLevel: 'warn',
      define: { MAIN_WINDOW_VITE_DEV_SERVER_URL: 'undefined', MAIN_WINDOW_VITE_NAME: JSON.stringify('main_window') },
      build: {
        ssr: 'src/' + entry + '.ts',
        outDir: join(directory, 'build'),
        emptyOutDir: false,
        rollupOptions: { external: ['electron'], output: { format: 'cjs', entryFileNames: entry + '.cjs' } },
      },
    });
  }
}

type Desktop = { page: Page; app: ElectronApplication };

async function launch(directory: string, use: (desktop: Desktop) => Promise<void>) {
  const db = await openDatabase(join(dataDirectories(directory).localData, 'pglite'), resolve('drizzle'));
  try {
    await insertNewCompletedActivities(db, completedActivities);
  } finally {
    await db.$client.close();
  }
  const app = await electron.launch({ args: [resolve('e2e-tests/app.cjs')], env: { ...process.env, E2E_DIRECTORY: directory } });
  try {
    const page = await app.firstWindow();
    page.on('pageerror', console.error);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('main').waitFor();
    await page.evaluate(async (tours) => {
      await window.desktopApi.settings.saveRouting('demo');
      await window.desktopApi.settings.savePlanActivities(true);
      for (const { name, plan } of tours) {
        await window.desktopApi.planning.save(name, plan);
      }
    }, plans);
    await use({ app, page });
  } finally {
    await app.close();
  }
}

export const test = base.extend<{ activityCount: number; open: (route: string) => Promise<void>; capture: (name: string) => Promise<void> }, { desktop: Desktop }>({
  desktop: [
    // oxlint-disable-next-line no-empty-pattern -- Playwright requires fixture destructuring.
    async ({}, use, workerInfo) => {
      await mkdir(output, { recursive: true });
      const directory = await mkdtemp(join(output, 'run-'));
      try {
        await buildApp(directory);
        await launch(directory, async (desktop) => {
          if (workerInfo.project.name === 'light') {
            await desktop.page.evaluate(() => window.desktopApi.settings.saveAppTheme('light'));
          }
          await use(desktop);
        });
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    },
    { scope: 'worker', timeout: 90000 },
  ],
  activityCount: completedActivities.length,
  page: async ({ desktop }, use) => {
    await use(desktop.page);
  },
  open: async ({ page }, use, testInfo) => {
    await use(async (route) => {
      // Reload directly on the requested route so the previous map cannot start tile requests.
      await page.evaluate((route) => history.replaceState(null, '', '#/' + route), route);
      await page.reload();
      await page.getByRole('main').waitFor();
      await expect(page.locator('html')).toHaveAttribute('data-theme', testInfo.project.name);
    });
  },
  capture: async ({ page }, use, testInfo) => {
    await use(async (name) => {
      if (await page.getByRole('region', { name: 'Map', exact: true, includeHidden: true }).count()) await page.waitForLoadState('networkidle');
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const path = join(output, testInfo.project.name === 'light' ? 'light' : '', name + '.png');
      await page.screenshot({ path, animations: 'disabled', scale: 'css' });
      await testInfo.attach(name, { path, contentType: 'image/png' });
      await expect(page).toHaveScreenshot(name + '.png');
    });
  },
});
