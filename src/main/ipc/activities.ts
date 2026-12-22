import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import type { ActivityImportResult } from '../../shared/types/desktop-api';
import { getActivityList, getActivityRoute, setActivityHidden } from '../activities/activities.repository';
import { deleteAllStoredActivities, deleteStoredActivity } from '../activities/delete-activities';
import { importFitActivities } from '../activities/import-fit-activities';
import { importGarminActivities } from '../activities/import-garmin-activities';

let importingActivities = false;

const reportImportStatus = (event: IpcMainInvokeEvent) => (status: string) => event.senderFrame?.send('activities:import-status', status);

export const registerActivitiesIpc = () => {
  ipcMain.handle('activities:list', () => getActivityList());
  ipcMain.handle('activities:get-route', (_event, id: number) => getActivityRoute(id));
  ipcMain.handle('activities:set-hidden', (_event, id: number, hideActivity: boolean) => setActivityHidden(id, hideActivity));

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
      return await importFitActivities(filePaths, reportImportStatus(event));
    } finally {
      importingActivities = false;
    }
  });

  ipcMain.handle('activities:delete', (_event, id: number) => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting an activity.');
    }

    deleteStoredActivity(id);
  });

  ipcMain.handle('activities:delete-all', (_event, deleteGarminDownloads: boolean) => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting local activity data.');
    }

    deleteAllStoredActivities(deleteGarminDownloads);
  });
};
