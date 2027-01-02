import { registerBackupIpc } from './main/ipc/backup';
import { app, BrowserWindow, dialog, shell } from 'electron';
import squirrelStartup from 'electron-squirrel-startup';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { registerCompletedActivitiesIpc } from './main/ipc/completed-activities';
import { registerGoogleMapsIpc } from './main/ipc/google-maps';
import { registerPlanningIpc } from './main/ipc/planning';
import { registerSettingsIpc } from './main/ipc/settings';
import { loadRemoteConfig } from './main/settings/remote-config';
import { getAppIconPath, userData } from './main/utils/paths';

const EXTERNAL_URLS = new Set([
  'https://overpass.ch/signup',
  'https://app.interline.io/products/tlv2_api/orders/new',
  'https://github.com/cappuccino-ape/waypoints',
  'https://github.com/cappuccino-ape/waypoints/releases',
  'https://connect.garmin.com/app/settings/personalApiToken',
  'https://www.openstreetmap.org/copyright',
  'https://openfreemap.org/',
  'https://mapterhorn.com/attribution/',
  'https://www.openmaptiles.org/',
  'https://openmaptiles.org/styles/maptiler-basic/',
]);

const appIconPath = getAppIconPath();

const showUpdateNotice = async (updateUrl?: string) => {
  const { response } = await dialog.showMessageBox({
    type: 'warning',
    title: 'Waypoints',
    message: 'This version of Waypoints is no longer supported.',
    detail: updateUrl ? `Install the latest version to continue.\n\n${updateUrl}` : 'Install the latest version to continue.',
    buttons: updateUrl ? ['Open update page', 'Quit'] : ['Quit'],
    cancelId: updateUrl ? 1 : 0,
    noLink: true,
  });

  if (updateUrl && response === 0) {
    await shell.openExternal(updateUrl);
  }
};

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 800,
    minWidth: 600,
    height: 600,
    minHeight: 600,
    icon: appIconPath,
    show: false,
    ...(process.platform === 'darwin' && {
      titleBarStyle: 'hidden' as const,
      // Center the native buttons in the 68px header.
      trafficLightPosition: { x: 16, y: 27 },
    }),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (process.platform === 'darwin') {
    const syncFullScreen = () => mainWindow.webContents.send('window:full-screen', mainWindow.isFullScreen());
    mainWindow.on('enter-full-screen', syncFullScreen);
    mainWindow.on('leave-full-screen', syncFullScreen);
    mainWindow.webContents.on('did-finish-load', syncFullScreen);
  }

  mainWindow.maximize();
  mainWindow.show();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (EXTERNAL_URLS.has(url)) {
      void shell.openExternal(url);
    } else {
      console.warn(`Blocked navigation to ${url}. Add the URL to EXTERNAL_URLS in src/main.ts`);
    }

    return { action: 'deny' };
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  // Open the DevTools.
  //mainWindow.webContents.openDevTools();
};

// Electron uses the profile directory for the single-instance lock.
if (!squirrelStartup) {
  mkdirSync(userData, { recursive: true });
  app.setPath('userData', userData);
  app.setPath('sessionData', userData);
}

if (!squirrelStartup && !app.requestSingleInstanceLock()) {
  app.quit();
} else if (!squirrelStartup) {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (window?.isMinimized()) window.restore();
    window?.focus();
  });

  if (process.platform === 'win32' && app.isPackaged) {
    // Match the ID Squirrel assigns to the app's shortcuts.
    app.setAppUserModelId(`com.squirrel.cappuccino_ape_waypoints.${path.basename(process.execPath, '.exe')}`);
  }

  app.whenReady().then(async () => {
    console.info('Application started.');

    if (!app.isPackaged) {
      app.dock?.setIcon(appIconPath);
    }

    const remoteConfig = await loadRemoteConfig();
    if (!remoteConfig.enabled) {
      try {
        await showUpdateNotice(remoteConfig.updateUrl);
      } catch (error) {
        console.error('Could not display the update notice or open the update page.', { error: String(error) });
      } finally {
        app.quit();
      }
      return;
    }

    registerSettingsIpc(remoteConfig);
    registerGoogleMapsIpc();
    registerPlanningIpc(remoteConfig);
    registerCompletedActivitiesIpc();
    registerBackupIpc();
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
