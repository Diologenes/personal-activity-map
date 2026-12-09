import { ipcRenderer, webUtils } from 'electron';
import type { GarminMapApi } from '../../../shared/types/garmin-map-api';

export const garminMapApi: GarminMapApi = {
  settings: {
    list: () => ipcRenderer.invoke('settings:list'),
    hasGarminApiKey: () => ipcRenderer.invoke('settings:has-garmin-api-key'),
    saveGarminApiKey: (apiKey: string) => ipcRenderer.invoke('settings:save-garmin-api-key', apiKey),
  },
  activities: {
    list: () => ipcRenderer.invoke('activities:list'),
    setHidden: (id, hideActivity) => ipcRenderer.invoke('activities:set-hidden', id, hideActivity),
    delete: (id) => ipcRenderer.invoke('activities:delete', id),
    deleteAll: () => ipcRenderer.invoke('activities:delete-all'),
    importGarmin: () => ipcRenderer.invoke('activities:import'),
    importFit: async (files) =>
      ipcRenderer.invoke(
        'activities:import-fit',
        files.map((file) => webUtils.getPathForFile(file)),
      ),
  },
};
