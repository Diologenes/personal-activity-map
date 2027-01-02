import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { z } from 'zod';
import type { GarminImportResult } from '../../shared/types/completed-activity-import';
import { withDatabase } from '../db/database';
import { getCompletedActivityList, getCompletedActivityRoute, getUniqueSections, setCompletedActivityHidden } from '../completed-activities/completed-activities.repository.mts';
import { importActivityFiles } from '../completed-activities/import-activity-files';
import { deleteAllStoredCompletedActivities, deleteStoredCompletedActivity } from '../completed-activities/delete-activities';
import { importGarminActivities } from '../completed-activities/import-garmin-activities';

let importingActivities = false;
export const isImportingActivities = () => importingActivities;

async function runImport<T>(event: IpcMainInvokeEvent, operation: (reportStatus: (status: string) => void) => Promise<T>) {
  importingActivities = true;
  try {
    return await operation((status) => event.senderFrame?.send('completed-activities:import-status', status));
  } finally {
    importingActivities = false;
  }
}

export const registerCompletedActivitiesIpc = () => {
  ipcMain.handle('completed-activities:list', () => withDatabase(getCompletedActivityList));
  ipcMain.handle('completed-activities:get-route', (_event, id: string) => withDatabase((db) => getCompletedActivityRoute(db, id)));
  ipcMain.handle('completed-activities:unique-sections', (_event, id: string) => withDatabase((db) => getUniqueSections(db, id)));
  ipcMain.handle('completed-activities:set-hidden', (_event, id: string, hideActivity: boolean) => withDatabase((db) => setCompletedActivityHidden(db, id, hideActivity)));

  ipcMain.handle('completed-activities:import-garmin', async (event): Promise<GarminImportResult> => {
    if (importingActivities) return { ok: false, code: 'import-failed' };
    return runImport(event, importGarminActivities);
  });

  ipcMain.handle('completed-activities:import-files', (event, filePaths: string[]) => {
    if (importingActivities) throw new Error('Wait for the current import to finish.');
    return runImport(event, (reportStatus) => withDatabase((db) => importActivityFiles(db, filePaths, reportStatus)));
  });

  ipcMain.handle('completed-activities:delete', (_event, id: string) => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting an activity.');
    }

    return withDatabase((db) => deleteStoredCompletedActivity(db, id));
  });

  ipcMain.handle('completed-activities:delete-all', (_event, value: unknown) => {
    const deleteGarminDownloads = z.boolean().parse(value);
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting local activity data.');
    }

    return withDatabase((db) => deleteAllStoredCompletedActivities(db, deleteGarminDownloads));
  });
};
