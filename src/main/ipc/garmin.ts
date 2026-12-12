import type { IpcMainInvokeEvent } from 'electron';
import type { ActivityImportResult } from '../../shared/types/garmin-map-api';
import { handleIpc } from '../adapter/ipc/handle-ipc';
import { getActivityList, setActivityHidden } from '../repositories/db.activities.repository';
import { deleteAllGarminActivities, deleteStoredActivity, importGarminActivities } from '../service/import-garmin-activities';
import { importFitActivities } from '../service/import-fit-activities';

let importingActivities = false;

const reportImportStatus = (event: IpcMainInvokeEvent) => (status: string) => event.senderFrame?.send('activities:import-status', status);

export const registerGarminIpc = () => {
  handleIpc('activities:list', () => getActivityList());
  handleIpc('activities:set-hidden', (_event, id: number, hideActivity: boolean) => setActivityHidden(id, hideActivity));

  handleIpc('activities:import-garmin', async (event): Promise<ActivityImportResult> => {
    if (importingActivities) return { ok: false, code: 'import-failed' };

    importingActivities = true;
    try {
      return await importGarminActivities(reportImportStatus(event));
    } finally {
      importingActivities = false;
    }
  });

  handleIpc('activities:import-fit', async (event, filePaths: string[]) => {
    if (importingActivities) throw new Error('Wait for the current import to finish.');

    importingActivities = true;
    try {
      return await importFitActivities(filePaths, reportImportStatus(event));
    } finally {
      importingActivities = false;
    }
  });

  handleIpc('activities:delete', (_event, id: number) => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting an activity.');
    }

    deleteStoredActivity(id);
  });

  handleIpc('activities:delete-all', () => {
    if (importingActivities) {
      throw new Error('Wait for the activity import to finish before deleting local activity data.');
    }

    deleteAllGarminActivities();
  });
};
