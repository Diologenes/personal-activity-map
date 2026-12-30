import { access, mkdir } from 'node:fs/promises';
import writeFileAtomic from 'write-file-atomic';
import type { GarminImportResult } from '../../shared/types/activity-import';
import { decryptGarminApiKey } from '../settings/garmin-api-key';
import { getSettings } from '../settings/settings.repository';
import { logger } from '../utils/logger';
import { withDatabase } from '../db/database';
import { getExistingGarminActivityIds, insertNewActivities } from './activities.repository.mts';
import { readGarminArchives } from './garmin/garmin-archives';
import type { GarminActivity } from './garmin/garmin-activity.schema';
import { garminDownloadDirectory, getGarminArchivePath } from '../utils/paths';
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
    await writeFileAtomic(archivePath, archive);
  }
};

export const importGarminActivities = async (reportStatus: (status: string) => void): Promise<GarminImportResult> => {
  logger.info('Importing garmin activities...');
  reportStatus(`Preparing the import ...`);
  try {
    const { garminApiKeyEncrypted } = await getSettings();
    const apiKey = await decryptGarminApiKey(garminApiKeyEncrypted);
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
    const existingGarminActivityIds = await withDatabase(getExistingGarminActivityIds);
    const activities = (await fetchAllActivities(accessToken)).filter(({ activityId }) => !existingGarminActivityIds.has(activityId));
    if (activities.length === 0) return { ok: true, importedCount: 0 };

    await saveActivityArchives(accessToken, activities, reportStatus);

    reportStatus('Reading activity archives ...');
    const archives = readGarminArchives(activities, reportStatus);
    return { ok: true, importedCount: await withDatabase((db) => insertNewActivities(db, archives)) };
  } catch (error) {
    logger.error('Activity import failed. %O', error);
    return { ok: false, code: 'import-failed' };
  }
};
