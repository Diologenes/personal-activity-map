import { randomUUID } from 'node:crypto';
import { access, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import type { ActivityImportResult } from '../../shared/types/desktop-api';
import { getSettings } from '../settings/settings.repository';
import { logger } from '../utils/logger';
import { getExistingGarminActivityIds, insertNewActivities, type NewActivity } from './activities.repository';
import { encodeRoutes } from './encode-routes.mjs';
import type { GarminActivity } from './garmin/garmin-activity.schema';
import { garminDownloadDirectory, getGarminArchivePath, readActivityRouteFromArchive } from './garmin/garmin-archives';
import { downloadActivityArchive, fetchAllActivities, getAccessToken } from './garmin/garmin-client';

const saveActivityArchives = async (accessToken: string, activities: readonly GarminActivity[], reportStatus: (status: string) => void): Promise<void> => {
  logger.info('Downloading activity archives...');
  await mkdir(garminDownloadDirectory, { recursive: true });

  for (const { activityId } of activities) {
    const archivePath = getGarminArchivePath(activityId);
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
    const newActivities: NewActivity[] = [];
    for (const activity of activities) {
      const routeGeoJson = await readActivityRouteFromArchive(getGarminArchivePath(activity.activityId));
      newActivities.push({
        garminActivityId: activity.activityId,
        activityType: activity.activityType.typeKey,
        activityName: activity.activityName,
        averageSpeed: activity.averageSpeed ?? null,
        avgElevation: activity.avgElevation ?? null,
        beginTimestamp: activity.beginTimestamp ?? null,
        calories: activity.calories ?? null,
        distance: activity.distance ?? null,
        duration: activity.duration ?? null,
        locationName: activity.locationName,
        movingDuration: activity.movingDuration ?? null,
        ...encodeRoutes(routeGeoJson),
        importSource: 'garmin',
      });
    }

    return { ok: true, importedCount: insertNewActivities(newActivities) };
  } catch (error) {
    logger.error('Activity import failed. %O', error);
    return { ok: false, code: 'import-failed' };
  }
};
