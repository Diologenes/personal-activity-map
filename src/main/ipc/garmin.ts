import { ipcMain } from 'electron';
import type { ActivityImportResult } from '../../shared/types/garmin-map-api';
import { getActivityList, setActivityHidden } from '../repositories/db.activities.repository';
import { deleteAllGarminActivities, deleteStoredActivity, importGarminActivities } from '../service/import-activities';
import { importFitActivities } from '../service/import-fit-activities';
import { getSettings } from './settings';

export const registerGarminIpc = () => {
  ipcMain.handle('activities:list', () => getActivityList());
  ipcMain.handle('activities:set-hidden', (_event, id: number, hideActivity: boolean) => setActivityHidden(id, hideActivity));

  let pendingImport: Promise<ActivityImportResult> | undefined;
  let importingFit = false;
  ipcMain.handle('activities:import', () => {
    if (importingFit) return { ok: false, code: 'import-failed' } satisfies ActivityImportResult;

    pendingImport ??= getSettings()
      .then(({ garminApiKey }) => importGarminActivities(garminApiKey))
      .catch((error: unknown): ActivityImportResult => {
        console.error('Activity import failed.', error);
        return { ok: false, code: 'import-failed' };
      })
      .finally(() => {
        pendingImport = undefined;
      });
    return pendingImport;
  });

  ipcMain.handle('activities:import-fit', async (_event, filePaths: string[]) => {
    if (pendingImport || importingFit) throw new Error('Wait for the current import to finish.');

    importingFit = true;
    try {
      return await importFitActivities(filePaths);
    } finally {
      importingFit = false;
    }
  });

  ipcMain.handle('activities:delete', (_event, id: number) => {
    if (pendingImport || importingFit) {
      throw new Error('Wait for the activity import to finish before deleting an activity.');
    }

    deleteStoredActivity(id);
  });

  ipcMain.handle('activities:delete-all', () => {
    if (pendingImport || importingFit) {
      throw new Error('Wait for the activity import to finish before deleting local activity data.');
    }

    deleteAllGarminActivities();
  });
};
