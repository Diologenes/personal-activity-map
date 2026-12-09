import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { GarminActivity, GarminActivityWithRoute } from '../../shared/schemas/garmin-activity.schema';
import type { ActivityImportResult } from '../../shared/types/garmin-map-api';
import { getLocalDataDirectory } from '../db/local-data-directory';
import { deleteActivity, deleteAllActivities, getExistingGarminActivityIds, getGarminActivityId, insertNewGarminActivities } from '../repositories/db.activities.repository';
import { downloadActivityArchive, fetchAllActivities, getAccessToken } from '../repositories/garmin.repository';
import { readActivityRouteFromArchive } from './activity-archive-reader';

const downloadDirectory = path.join(getLocalDataDirectory(), 'garmin-downloads');
const getArchivePath = (activityId: number) => path.join(downloadDirectory, `${activityId}.zip`);

const saveActivityArchives = async (accessToken: string, activities: readonly GarminActivity[]): Promise<void> => {
  console.log('Downloading activity archives...');
  await mkdir(downloadDirectory, { recursive: true });

  for (const { activityId } of activities) {
    const archivePath = getArchivePath(activityId);
    try {
      await access(archivePath);
      continue;
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
        throw error;
      }
    }

    const archive = await downloadActivityArchive(accessToken, activityId);
    const temporaryPath = `${archivePath}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporaryPath, archive);
      await rename(temporaryPath, archivePath);
    } finally {
      await rm(temporaryPath, { force: true });
    }
  }
};

export const importGarminActivities = async (garminApiKey: string): Promise<ActivityImportResult> => {
  console.log('Importing activities...');
  const apiKey = garminApiKey.trim();
  if (!apiKey) {
    return { ok: false, code: 'missing-api-key' };
  }

  const accessToken = await getAccessToken(apiKey);
  if (accessToken === null) return { ok: false, code: 'invalid-api-key' };

  const existingGarminActivityIds = getExistingGarminActivityIds();
  const activities = (await fetchAllActivities(accessToken)).filter(({ activityId }) => !existingGarminActivityIds.has(activityId));
  if (activities.length === 0) return { ok: true, importedCount: 0 };

  await saveActivityArchives(accessToken, activities);

  const activitiesWithRoutes: GarminActivityWithRoute[] = [];
  for (const activity of activities) {
    const routeGeoJson = await readActivityRouteFromArchive(getArchivePath(activity.activityId));
    activitiesWithRoutes.push({ ...activity, routeGeoJson });
  }

  return { ok: true, importedCount: insertNewGarminActivities(activitiesWithRoutes) };
};

export const deleteStoredActivity = (id: number): void => {
  const garminActivityId = getGarminActivityId(id);
  if (garminActivityId !== null) rmSync(getArchivePath(garminActivityId), { force: true });
  deleteActivity(id);
};

export const deleteAllGarminActivities = (): void => {
  deleteAllActivities();
  rmSync(downloadDirectory, { recursive: true, force: true });
};
