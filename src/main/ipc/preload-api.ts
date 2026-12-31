import { ipcRenderer, webUtils, type IpcRendererEvent } from 'electron';
import type { DesktopApi } from '../../shared/types/desktop-api';

const invokeImport = async <Result>(channel: string, onStatus: (status: string) => void, ...args: unknown[]): Promise<Result> => {
  const listener = (_event: IpcRendererEvent, status: string) => onStatus(status);
  ipcRenderer.on('activities:import-status', listener);
  try {
    return await ipcRenderer.invoke(channel, ...args);
  } finally {
    ipcRenderer.removeListener('activities:import-status', listener);
  }
};

export const desktopApi: DesktopApi = {
  isMac: process.platform === 'darwin',
  planning: {
    routes: () => ipcRenderer.invoke('plan:routes'),
    list: (page) => ipcRenderer.invoke('plan:list', page),
    delete: (id) => ipcRenderer.invoke('plan:delete', id),
    exportGpx: (id) => ipcRenderer.invoke('plan:export-gpx', id),
    get: (id) => ipcRenderer.invoke('plan:get', id),
    rename: (id, name) => ipcRenderer.invoke('plan:rename', id, name),
    save: (name, plan, id) => ipcRenderer.invoke('plan:save', name, plan, id),
    drive: (home, start, preferences) => ipcRenderer.invoke('plan:drive', home, start, preferences),
    route: (profile, locations) => ipcRenderer.invoke('plan:route', profile, locations),
  },
  settings: {
    list: () => ipcRenderer.invoke('settings:list'),
    saveRouting: (provider, apiKey) => ipcRenderer.invoke('settings:save-routing', provider, apiKey),
    saveHomePoint: (point) => ipcRenderer.invoke('settings:save-home-point', point),
    saveRoutePreferences: (preferences) => ipcRenderer.invoke('settings:save-route-preferences', preferences),
    saveDrivePreferences: (preferences) => ipcRenderer.invoke('settings:save-drive-preferences', preferences),
    savePlanActivities: (enabled) => ipcRenderer.invoke('settings:save-plan-activities', enabled),
    saveUniqueSections: (enabled) => ipcRenderer.invoke('settings:save-unique-sections', enabled),
    saveLanguage: (language) => ipcRenderer.invoke('settings:save-language', language),
    saveAppTheme: (theme) => ipcRenderer.invoke('settings:save-app-theme', theme),
    saveContours: (enabled) => ipcRenderer.invoke('settings:save-contours', enabled),
    saveHillshade: (value) => ipcRenderer.invoke('settings:save-hillshade', value),
    saveMapTheme: (theme) => ipcRenderer.invoke('settings:save-map-theme', theme),
    saveGarminApiKey: (apiKey: string) => ipcRenderer.invoke('settings:save-garmin-api-key', apiKey),
    openLicenses: () => ipcRenderer.invoke('settings:open-licenses'),
    openLocalDataDirectory: () => ipcRenderer.invoke('settings:open-local-data-directory'),
  },
  activities: {
    list: () => ipcRenderer.invoke('activities:list'),
    getRoute: (id) => ipcRenderer.invoke('activities:get-route', id),
    getUniqueSections: (id) => ipcRenderer.invoke('activities:unique-sections', id),
    setHidden: (id, hideActivity) => ipcRenderer.invoke('activities:set-hidden', id, hideActivity),
    delete: (id) => ipcRenderer.invoke('activities:delete', id),
    deleteAll: (deleteGarminDownloads) => ipcRenderer.invoke('activities:delete-all', deleteGarminDownloads),
    importGarmin: (onStatus) => invokeImport('activities:import-garmin', onStatus),
    importFiles: (files, onStatus) =>
      invokeImport(
        'activities:import-files',
        onStatus,
        files.map((file) => webUtils.getPathForFile(file)),
      ),
  },
};
