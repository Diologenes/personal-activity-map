import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { z } from 'zod';
import type { GarminImportResult } from '../../shared/types/activity-import';
import { withDatabase } from '../db/database';
import { getActivityList, getActivityRoute, getUniqueSections, setActivityHidden } from '../activities/activities.repository.mts';
import { importActivityFiles } from '../activities/import-activity-files';
import { deleteAllStoredActivities, deleteStoredActivity } from '../activities/delete-activities';
import { importGarminActivities } from '../activities/import-garmin-activities';

let importingActivities = false;

async function runImport<T>(event: IpcMainInvokeEvent, operation: (reportStatus: (status: string) => void) => Promise<T>) {
  importingActivities = true;
  try {
    return await operation((status) => event.senderFrame?.send('activities:import-status', status));
  } finally {
    importingActivities = false;
  }
}

export const registerActivitiesIpc = () => {
  ipcMain.handle('activities:list', () => withDatabase(getActivityList));
  ipcMain.handle('activities:get-route', (_event, id: number) => withDatabase((db) => getActivityRoute(db, id)));
  ipcMain.handle('activities:unique-sections', (_event, id: number) => withDatabase((db) => getUniqueSections(db, id)));
  ipcMain.handle('activities:set-hidden', (_event, id: number, hideActivity: boolean) => withDatabase((db) => setActivityHidden(db, id, hideActivity)));

  ipcMain.handle('activities:import-garmin', async (event): Promise<GarminImportResult> => {
    if (importingActivities) return { ok: false, code: 'import-failed' };
    return runImport(event, importGarminActivities);
  });

  ipcMain.handle('activities:import-files', (event, filePaths: string[]) => {
    if (importingActivities) throw new Error('Wait for the current import to finish.');
    return runImport(event, (reportStatus) => withDatabase((db) => importActivityFiles(db, filePaths, reportStatus)));
  });

  ipcMain.handle('activities:delete', (_event, id: number) => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting an activity.');
    }

    return withDatabase((db) => deleteStoredActivity(db, id));
  });

  ipcMain.handle('activities:delete-all', (_event, value: unknown) => {
    const deleteGarminDownloads = z.boolean().parse(value);
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting local activity data.');
    }

    return withDatabase((db) => deleteAllStoredActivities(db, deleteGarminDownloads));
  });
};
