import { rm } from 'node:fs/promises';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { deleteCompletedActivity, deleteAllCompletedActivities, getGarminActivityId } from './completed-activities.repository.mts';
import { garminDownloadDirectory, getGarminArchivePath } from '../utils/paths';

export const deleteStoredCompletedActivity = async (db: PgliteDatabase, id: number) => {
  console.info(`Deleting activity for "${id}"...`);
  const garminActivityId = await getGarminActivityId(db, id);
  if (garminActivityId !== null) await rm(getGarminArchivePath(garminActivityId), { force: true });
  await deleteCompletedActivity(db, id);
};

export const deleteAllStoredCompletedActivities = async (db: PgliteDatabase, deleteGarminDownloads: boolean) => {
  console.info('Deleting all activities...');
  await deleteAllCompletedActivities(db);
  if (deleteGarminDownloads) await rm(garminDownloadDirectory, { recursive: true, force: true });
};
