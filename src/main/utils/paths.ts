import { app } from 'electron';
import path from 'node:path';

const getResourcePath = (name: string, developmentDirectory = '') =>
  app.isPackaged ? path.join(process.resourcesPath, name) : path.join(app.getAppPath(), developmentDirectory, name);

// Keep existing activity data and settings independent of the display name.
export const getLocalDataDirectory = () => path.join(app.getPath('appData'), 'PersonalActivityMap', 'LocalAppData');
export const getMigrationsDirectory = () => getResourcePath('drizzle');
export const getAppIconPath = () => getResourcePath('app-icon.png', 'assets');
export const getLicensesPath = () => getResourcePath('THIRD-PARTY-LICENSES.txt', 'assets');

export const garminDownloadDirectory = path.join(getLocalDataDirectory(), 'garmin-downloads');
export const getGarminArchivePath = (activityId: number) => path.join(garminDownloadDirectory, `${activityId}.zip`);
