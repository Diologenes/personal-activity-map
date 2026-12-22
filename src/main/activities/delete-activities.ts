import { rmSync } from 'node:fs';
import { compactDatabase } from '../db/database';
import { logger } from '../utils/logger';
import { deleteActivity, deleteAllActivities, getGarminActivityId } from './activities.repository';
import { garminDownloadDirectory, getGarminArchivePath } from './garmin/garmin-archives';

export const deleteStoredActivity = (id: number): void => {
  logger.info(`Deleting activity for "${id}"...`);
  const garminActivityId = getGarminActivityId(id);
  if (garminActivityId !== null) rmSync(getGarminArchivePath(garminActivityId), { force: true });
  deleteActivity(id);
};

export const deleteAllStoredActivities = (deleteGarminDownloads: boolean): void => {
  logger.info('Deleting all activities...');
  deleteAllActivities();
  if (deleteGarminDownloads === true) rmSync(garminDownloadDirectory, { recursive: true, force: true });

  try {
    compactDatabase();
  } catch (error) {
    logger.warn('Could not reclaim disk space after deleting local activity data. %O', error);
  }
};
