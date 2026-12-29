import { defineConfig } from 'playwright/test';

export default defineConfig({
  testDir: 'e2e-tests/specs',
  workers: 1,
  outputDir: 'out/test-results',
  snapshotPathTemplate: 'e2e-tests/snapshots/{platform}/{projectName}/{arg}{ext}',
  projects: [{ name: 'dark' }, { name: 'light' }],
  updateSnapshots: 'none',
  expect: {
    timeout: 15000,
    toHaveScreenshot: { stylePath: 'e2e-tests/snapshot.css', scale: 'css', animations: 'disabled' },
  },
});
