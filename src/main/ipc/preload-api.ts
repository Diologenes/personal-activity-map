import { ipcRenderer, webUtils, type IpcRendererEvent } from 'electron';
import type { DesktopApi } from '../../shared/types/desktop-api';

const invokeImport = async <Result>(channel: string, onStatus: (status: string) => void, ...args: unknown[]): Promise<Result> => {
  const listener = (_event: IpcRendererEvent, status: string) => onStatus(status);
  ipcRenderer.on('completed-activities:import-status', listener);
  try {
    return await ipcRenderer.invoke(channel, ...args);
  } finally {
    ipcRenderer.removeListener('completed-activities:import-status', listener);
  }
};

export const desktopApi: DesktopApi = {
  isMac: process.platform === 'darwin',
  openGoogleDirections: (home, start) => ipcRenderer.invoke('map:open-google-directions', home, start),
  openGoogleMaps: (point, zoom) => ipcRenderer.invoke('map:open-google-maps', point, zoom),
  backup: {
    counts: () => ipcRenderer.invoke('backup:counts'),
    selectDestination: (selection) => ipcRenderer.invoke('backup:select-destination', selection),
    create: (token) => ipcRenderer.invoke('backup:create', token),
    selectSource: () => ipcRenderer.invoke('backup:select-source'),
    restore: (token) => ipcRenderer.invoke('backup:restore', token),
  },
  planning: {
    routes: () => ipcRenderer.invoke('plan:routes'),
    list: (page) => ipcRenderer.invoke('plan:list', page),
    delete: (id) => ipcRenderer.invoke('plan:delete', id),
    exportGpx: (id) => ipcRenderer.invoke('plan:export-gpx', id),
    get: (id) => ipcRenderer.invoke('plan:get', id),
    rename: (id, name) => ipcRenderer.invoke('plan:rename', id, name),
    importGpx: (name, track, creator) => ipcRenderer.invoke('plan:import-gpx', name, track, creator),
    save: (name, plan, id) => ipcRenderer.invoke('plan:save', name, plan, id),
    getCachedDrive: (id, params) => ipcRenderer.invoke('plan:get-cached-drive', id, params),
    cacheDrive: (id, params, drive) => ipcRenderer.invoke('plan:cache-drive', id, params, drive),
    drive: (home, start, preferences) => ipcRenderer.invoke('plan:drive', home, start, preferences),
    route: (profile, locations) => ipcRenderer.invoke('plan:route', profile, locations),
  },
  settings: {
    availableVersion: () => ipcRenderer.invoke('settings:available-version'),
    list: () => ipcRenderer.invoke('settings:list'),
    saveRouting: (provider, apiKey) => ipcRenderer.invoke('settings:save-routing', provider, apiKey),
    saveHomePoint: (point) => ipcRenderer.invoke('settings:save-home-point', point),
    saveRoutePreferences: (preferences) => ipcRenderer.invoke('settings:save-route-preferences', preferences),
    saveDrivePreferences: (preferences) => ipcRenderer.invoke('settings:save-drive-preferences', preferences),
    savePlanActivities: (enabled) => ipcRenderer.invoke('settings:save-plan-activities', enabled),
    saveUniqueSections: (enabled) => ipcRenderer.invoke('settings:save-unique-sections', enabled),
    saveLanguage: (language) => ipcRenderer.invoke('settings:save-language', language),
    saveAppTheme: (theme) => ipcRenderer.invoke('settings:save-app-theme', theme),
    saveMapMarkers: (markers) => ipcRenderer.invoke('settings:save-map-markers', markers),
    saveContours: (enabled) => ipcRenderer.invoke('settings:save-contours', enabled),
    saveHillshade: (value) => ipcRenderer.invoke('settings:save-hillshade', value),
    saveMapTheme: (theme) => ipcRenderer.invoke('settings:save-map-theme', theme),
    saveGarminApiKey: (apiKey: string) => ipcRenderer.invoke('settings:save-garmin-api-key', apiKey),
    openLicenses: () => ipcRenderer.invoke('settings:open-licenses'),
    deleteAllData: () => ipcRenderer.invoke('settings:delete-all-data'),
    openLocalDataDirectory: () => ipcRenderer.invoke('settings:open-local-data-directory'),
  },
  completedActivities: {
    list: () => ipcRenderer.invoke('completed-activities:list'),
    getRoute: (id) => ipcRenderer.invoke('completed-activities:get-route', id),
    getUniqueSections: (id) => ipcRenderer.invoke('completed-activities:unique-sections', id),
    setHidden: (id, hideActivity) => ipcRenderer.invoke('completed-activities:set-hidden', id, hideActivity),
    delete: (id) => ipcRenderer.invoke('completed-activities:delete', id),
    deleteAll: (deleteGarminDownloads) => ipcRenderer.invoke('completed-activities:delete-all', deleteGarminDownloads),
    importGarmin: (onStatus) => invokeImport('completed-activities:import-garmin', onStatus),
    importFiles: (files, onStatus) =>
      invokeImport(
        'completed-activities:import-files',
        onStatus,
        files.map((file) => webUtils.getPathForFile(file)),
      ),
  },
};
