import { app } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';

const appDataDirectory = app.getPath('appData');
const userDataDirectory = app.getPath('userData');
const defaultUserDataDirectory = path.join(appDataDirectory, app.getName());
const localDataDirectory = path.join(userDataDirectory, 'LocalAppData');
const previousAppNames = ['personal-heatmap-for-garmin-connect', 'garmin-personal-heatmap'];

const legacyDataDirectory = userDataDirectory === defaultUserDataDirectory && !existsSync(localDataDirectory) ? previousAppNames.map((name) => path.join(appDataDirectory, name, 'LocalAppData')).find((directory) => existsSync(directory)) : undefined;

export const getLocalDataDirectory = () => legacyDataDirectory ?? localDataDirectory;
