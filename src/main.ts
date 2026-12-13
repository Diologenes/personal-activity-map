import { app, BrowserWindow, shell } from 'electron';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { registerActivitiesIpc } from './main/ipc/activities';
import { registerSettingsIpc } from './main/ipc/settings';
import { logger } from './main/utils/logger';
import { getAppIconPath } from './main/utils/paths';

const EXTERNAL_URLS = new Set([
  'https://connect.garmin.com/app/settings/personalApiToken',
  'https://www.openstreetmap.org/copyright',
  'https://openfreemap.org/',
  'https://www.openmaptiles.org/',
  'https://openmaptiles.org/styles/maptiler-basic/',
]);

const appIconPath = getAppIconPath();

const handleSquirrelEvent = (): boolean => {
  if (process.platform !== 'win32' || !app.isPackaged) return false;

  let shortcutCommand: string;
  switch (process.argv[1]) {
    case '--squirrel-install':
    case '--squirrel-updated':
      shortcutCommand = '--createShortcut';
      break;
    case '--squirrel-uninstall':
      shortcutCommand = '--removeShortcut';
      break;
    case '--squirrel-obsolete':
      app.quit();
      return true;
    default:
      return false;
  }

  const updateExe = path.resolve(path.dirname(process.execPath), '..', 'Update.exe');
  execFile(updateExe, [shortcutCommand, path.basename(process.execPath)], { windowsHide: true }, (error) => {
    if (error) logger.error(`Squirrel ${shortcutCommand} failed: ${error.message}`);
    app.quit();
  });
  return true;
};

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    icon: appIconPath,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.maximize();
  mainWindow.show();

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (EXTERNAL_URLS.has(url)) {
      void shell.openExternal(url);
    } else {
      logger.warn(`Blocked navigation to ${url}. Add the URL to EXTERNAL_URLS in src/main.ts`);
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

if (!handleSquirrelEvent()) {
  if (process.platform === 'win32' && app.isPackaged) {
    // Match the ID Squirrel assigns to the app's shortcuts.
    app.setAppUserModelId(`com.squirrel.personal_activity_map.${path.basename(process.execPath, '.exe')}`);
  }

  app.whenReady().then(() => {
    logger.info('Application started.');

    if (!app.isPackaged) {
      app.dock?.setIcon(appIconPath);
    }

    registerSettingsIpc();
    registerActivitiesIpc();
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
