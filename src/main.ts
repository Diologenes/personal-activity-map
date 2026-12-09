import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { registerGarminIpc } from './main/ipc/garmin';
import { registerSettingsIpc } from './main/ipc/settings';

const EXTERNAL_URLS = new Set(['https://connect.garmin.com/app/settings/personalApiToken', 'https://www.openstreetmap.org/copyright', 'https://openfreemap.org/', 'https://www.openmaptiles.org/', 'https://openmaptiles.org/styles/maptiler-basic/']);

if (started) {
  app.quit();
}

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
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

app.whenReady().then(() => {
  registerSettingsIpc();
  registerGarminIpc();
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
