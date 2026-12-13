import { app } from 'electron';
import path from 'node:path';

const getResourcePath = (name: string, developmentDirectory = '') =>
  app.isPackaged ? path.join(process.resourcesPath, name) : path.join(app.getAppPath(), developmentDirectory, name);

export const getLocalDataDirectory = () => path.join(app.getPath('userData'), 'LocalAppData');
export const getMigrationsDirectory = () => getResourcePath('drizzle');
export const getAppIconPath = () => getResourcePath('app-icon.png', 'assets');
export const getLicensesPath = () => getResourcePath('THIRD-PARTY-LICENSES.txt', 'assets');
