import { rm } from 'node:fs/promises';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { deleteActivity, deleteAllActivities, getGarminActivityId } from './activities.repository.mts';
import { garminDownloadDirectory, getGarminArchivePath } from '../utils/paths';

export const deleteStoredActivity = async (db: PgliteDatabase, id: number) => {
  console.info(`Deleting activity for "${id}"...`);
  const garminActivityId = await getGarminActivityId(db, id);
  if (garminActivityId !== null) await rm(getGarminArchivePath(garminActivityId), { force: true });
  await deleteActivity(db, id);
};

export const deleteAllStoredActivities = async (db: PgliteDatabase, deleteGarminDownloads: boolean) => {
  console.info('Deleting all activities...');
  await deleteAllActivities(db);
  if (deleteGarminDownloads) await rm(garminDownloadDirectory, { recursive: true, force: true });
};
