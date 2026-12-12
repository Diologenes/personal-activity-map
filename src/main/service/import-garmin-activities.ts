import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { GarminActivity, GarminActivityWithRoute } from '../../shared/schemas/garmin-activity.schema';
import type { ActivityImportResult } from '../../shared/types/garmin-map-api';
import { compactDatabase } from '../db/database';
import { deleteActivity, deleteAllActivities, getExistingGarminActivityIds, getGarminActivityId, insertNewGarminActivities } from '../repositories/db.activities.repository';
import { downloadActivityArchive, fetchAllActivities, getAccessToken } from '../repositories/garmin.repository';
import { getSettings } from '../repositories/settings.repository';
import { logger } from '../utils/logger';
import { getLocalDataDirectory } from '../utils/paths';
import { readActivityRouteFromArchive } from './activity-archive-reader';

const downloadDirectory = path.join(getLocalDataDirectory(), 'garmin-downloads');
const getArchivePath = (activityId: number) => path.join(downloadDirectory, `${activityId}.zip`);

const saveActivityArchives = async (accessToken: string, activities: readonly GarminActivity[], reportStatus: (status: string) => void): Promise<void> => {
  logger.info('Downloading activity archives...');
  await mkdir(downloadDirectory, { recursive: true });

  for (const { activityId } of activities) {
    const archivePath = getArchivePath(activityId);
    try {
      await access(archivePath);
      continue;
    } catch (error) {
      // If file is missing (ENOENT) go on. Otherwise, propagate all other access errors.
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
        logger.error('Error when accessing activity archive for "%s" %O', archivePath, error);
        throw error;
      }
    }

    reportStatus(`Downloading Garmin activity "${activityId}" ...`);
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

export const importGarminActivities = async (reportStatus: (status: string) => void): Promise<ActivityImportResult> => {
  logger.info('Importing garmin activities...');
  reportStatus(`Preparing the import ...`);
  try {
    const { garminApiKey } = await getSettings();
    const apiKey = garminApiKey.trim();
    if (!apiKey) {
      logger.info('Missing garmin api key');
      return { ok: false, code: 'missing-api-key' };
    }

    const accessToken = await getAccessToken(apiKey);
    if (accessToken === null) {
      logger.info('Invalid garmin api key');
      return { ok: false, code: 'invalid-api-key' };
    }

    reportStatus(`Fetching activity data ...`);
    const existingGarminActivityIds = getExistingGarminActivityIds();
    const activities = (await fetchAllActivities(accessToken)).filter(({ activityId }) => !existingGarminActivityIds.has(activityId));
    if (activities.length === 0) return { ok: true, importedCount: 0 };

    await saveActivityArchives(accessToken, activities, reportStatus);

    reportStatus('Reading activity archives ...');
    const activitiesWithRoutes: GarminActivityWithRoute[] = [];
    for (const activity of activities) {
      const routeGeoJson = await readActivityRouteFromArchive(getArchivePath(activity.activityId));
      activitiesWithRoutes.push({ ...activity, routeGeoJson });
    }

    return { ok: true, importedCount: insertNewGarminActivities(activitiesWithRoutes) };
  } catch (error) {
    logger.error('Activity import failed. %O', error);
    return { ok: false, code: 'import-failed' };
  }
};

export const deleteStoredActivity = (id: number): void => {
  logger.info(`Deleting activity for "${id}"...`);
  const garminActivityId = getGarminActivityId(id);
  if (garminActivityId !== null) rmSync(getArchivePath(garminActivityId), { force: true });
  deleteActivity(id);
};

export const deleteAllGarminActivities = (): void => {
  logger.info('Deleting all activities...');
  deleteAllActivities();
  rmSync(downloadDirectory, { recursive: true, force: true });

  try {
    compactDatabase();
  } catch (error) {
    logger.warn('Could not reclaim disk space after deleting local activity data. %O', error);
  }
};
