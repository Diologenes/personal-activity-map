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
  settings: {
    list: () => ipcRenderer.invoke('settings:list'),
    saveUniqueSections: (enabled) => ipcRenderer.invoke('settings:save-unique-sections', enabled),
    saveLanguage: (language) => ipcRenderer.invoke('settings:save-language', language),
    saveAppTheme: (theme) => ipcRenderer.invoke('settings:save-app-theme', theme),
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
    importFit: async (files, onStatus) =>
      invokeImport(
        'activities:import-fit',
        onStatus,
        files.map((file) => webUtils.getPathForFile(file)),
      ),
  },
};
