import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { z } from 'zod';
import type { ActivityImportResult } from '../../shared/types/desktop-api';
import { withDatabase } from '../db/database';
import { getActivityList, getActivityRoute, getUniqueSections, setActivityHidden } from '../activities/activities.repository.mts';
import { importFitActivities } from '../activities/import-fit-activities';
import { deleteAllStoredActivities, deleteStoredActivity } from '../activities/delete-activities';
import { importGarminActivities } from '../activities/import-garmin-activities';

let importingActivities = false;

const reportImportStatus = (event: IpcMainInvokeEvent) => (status: string) => event.senderFrame?.send('activities:import-status', status);

export const registerActivitiesIpc = () => {
  ipcMain.handle('activities:list', () => withDatabase(getActivityList));
  ipcMain.handle('activities:get-route', (_event, id: number) => withDatabase((db) => getActivityRoute(db, id)));
  ipcMain.handle('activities:unique-sections', (_event, id: number) => withDatabase((db) => getUniqueSections(db, id)));
  ipcMain.handle('activities:set-hidden', (_event, id: number, hideActivity: boolean) => withDatabase((db) => setActivityHidden(db, id, hideActivity)));

  ipcMain.handle('activities:import-garmin', async (event): Promise<ActivityImportResult> => {
    if (importingActivities) return { ok: false, code: 'import-failed' };

    importingActivities = true;
    try {
      return await importGarminActivities(reportImportStatus(event));
    } finally {
      importingActivities = false;
    }
  });

  ipcMain.handle('activities:import-fit', async (event, filePaths: string[]) => {
    if (importingActivities) throw new Error('Wait for the current import to finish.');

    importingActivities = true;
    try {
      return await withDatabase((db) => importFitActivities(db, filePaths, reportImportStatus(event)));
    } finally {
      importingActivities = false;
    }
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
