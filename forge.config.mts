import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerZIP } from '@electron-forge/maker-zip';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerRpm } from '@electron-forge/maker-rpm';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';

import { generateLicenses } from './scripts/licenses.mjs';

const appIcon = './assets/app-icon';

// Forge flips these fuses before signing the application.
const fusesPlugin = new FusesPlugin({
  version: FuseVersion.V1,
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableCookieEncryption]: true,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
});

const config: ForgeConfig = {
  packagerConfig: {
    appBundleId: 'io.github.cappuccino-ape.waypoints',
    asar: true,
    icon: appIcon,
    extraResource: ['./drizzle', `${appIcon}.png`, './assets/THIRD-PARTY-LICENSES.txt'],
    afterExtract: [
      async ({ buildPath, platform }) => {
        // The macOS ZIP contains only the .app, but Electron ships Chromium's notices beside it.
        if (platform !== 'darwin' && platform !== 'mas') return;
        const notices = 'LICENSES.chromium.html';
        await copyFile(join(buildPath, notices), join(buildPath, 'Electron.app', 'Contents', 'Resources', notices));
      },
    ],
    // PGlite resolves its WASM, data and extension files relative to the installed modules.
    prune: false,
    ignore: (file) => {
      if (!file || file === '/node_modules' || file === '/node_modules/@electric-sql' || /^\/\.vite(?:\/|$)/.test(file)) return false;
      return !/^\/node_modules\/@electric-sql\/pglite(?:-postgis)?(?:\/|$)/.test(file);
    },
    // Seal the final macOS bundle after Electron and its resources are modified.
    osxSign: {
      identity: '-',
      identityValidation: false,
      preAutoEntitlements: false,
      continueOnError: false,
      // Ad hoc signatures have no team ID for the hardened runtime's library validation.
      optionsForFile: () => ({ hardenedRuntime: false }),
    },
  },
  rebuildConfig: {},
  hooks: {
    preStart: generateLicenses,
    prePackage: async (_config, platform) => {
      await generateLicenses();
      // The app does not use cookies, so the macOS package can avoid a Keychain prompt.
      fusesPlugin.fusesConfig[FuseV1Options.EnableCookieEncryption] = platform !== 'darwin' && platform !== 'mas';
    },
  },
  makers: [
    new MakerSquirrel({
      name: 'cappuccino_ape_waypoints',
      setupIcon: `${appIcon}.ico`,
      loadingGif: './assets/windows-install-splash.gif',
    }),
    new MakerZIP({}, ['darwin']),
    new MakerRpm({ options: { icon: `${appIcon}.png` } }),
    new MakerDeb({ options: { icon: `${appIcon}.png` } }),
  ],
  plugins: [
    new VitePlugin({
      build: [
        {
          // `entry` is just an alias for `build.lib.entry` in the corresponding file of `config`.
          entry: 'src/main.ts',
          config: 'vite.main.config.mts',
          target: 'main',
        },
        {
          entry: 'src/preload.ts',
          config: 'vite.preload.config.mts',
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window',
          config: 'vite.renderer.config.mts',
        },
      ],
    }),
    fusesPlugin,
  ],
};

export default config;
