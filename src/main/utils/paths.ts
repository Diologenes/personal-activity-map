import { app } from 'electron';
import path from 'node:path';
import { dataDirectories } from './data-directories.mts';

const getResourcePath = (name: string, developmentDirectory = '') =>
  app.isPackaged ? path.join(process.resourcesPath, name) : path.join(app.getAppPath(), developmentDirectory, name);

export const { userData, localData } = dataDirectories(app.getPath('appData'));
export const getLocalDataDirectory = () => localData;
export const getMigrationsDirectory = () => getResourcePath('drizzle');
export const getAppIconPath = () => getResourcePath('app-icon.png', 'assets');
export const getLicensesPath = () => getResourcePath('THIRD-PARTY-LICENSES.txt', 'assets');

export const garminDownloadDirectory = path.join(getLocalDataDirectory(), 'garmin-downloads');
export const getGarminArchivePath = (activityId: number) => path.join(garminDownloadDirectory, `${activityId}.zip`);
