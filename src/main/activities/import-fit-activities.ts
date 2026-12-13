import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import type { ManualImportResult } from '../../shared/types/desktop-api';
import { logger } from '../utils/logger';
import { insertNewActivities, type NewActivity } from './activities.repository';
import { encodeRoutes } from './encode-routes.mjs';
import { readFitActivity } from './fit-activity-reader';

const decompress = promisify(gunzip);

const sum = (values: (number | undefined)[]): number | null => {
  let total = 0;
  for (const value of values) {
    if (value === undefined) return null;
    total += value;
  }
  return total;
};

const readManualActivity = async (filePath: string): Promise<NewActivity> => {
  if (!/\.fit(?:\.gz)?$/i.test(filePath)) throw new Error('Choose a .fit or .fit.gz file.');

  const file = await readFile(filePath);
  const data = /\.gz$/i.test(filePath) ? await decompress(file) : file;
  const { sessions, features, firstRecordTime } = readFitActivity(data);
  if (sessions.length === 0) throw new Error('The FIT file has no activity session.');

  const startTimes = sessions.flatMap(({ startTime }) => (startTime instanceof Date && Number.isFinite(startTime.getTime()) ? [startTime.getTime()] : []));
  const recordTimestamp = firstRecordTime instanceof Date ? firstRecordTime.getTime() : NaN;
  const beginTimestamp = startTimes.length > 0 ? Math.min(...startTimes) : Number.isFinite(recordTimestamp) ? recordTimestamp : null;
  const sport: unknown = sessions[0].sport;
  const activityType = sessions.length > 1 ? 'multisport' : typeof sport === 'string' ? sport : 'unknown';
  const sportLabel = activityType.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^[a-z]/, (letter) => letter.toUpperCase());

  return {
    fitSha256: createHash('sha256').update(data).digest('hex'),
    importSource: 'fit-import',
    activityName: `Fit Import (${sportLabel})`,
    activityType,
    locationName: '',
    beginTimestamp,
    distance: sum(sessions.map(({ totalDistance }) => totalDistance)),
    duration: sum(sessions.map(({ totalElapsedTime, totalTimerTime }) => totalElapsedTime ?? totalTimerTime)),
    movingDuration: sum(sessions.map(({ totalMovingTime }) => totalMovingTime)),
    calories: sum(sessions.map(({ totalCalories }) => totalCalories)),
    averageSpeed: sessions.length === 1 ? (sessions[0].enhancedAvgSpeed ?? sessions[0].avgSpeed) : null,
    avgElevation: sessions.length === 1 ? (sessions[0].enhancedAvgAltitude ?? sessions[0].avgAltitude) : null,
    ...encodeRoutes({ type: 'FeatureCollection', features }),
  };
};

export const importFitActivities = async (filePaths: readonly string[], reportStatus: (status: string) => void): Promise<ManualImportResult> => {
  logger.info('Importing FIT activities...');
  const activities: NewActivity[] = [];
  const failures: ManualImportResult['failures'] = [];

  for (const filePath of filePaths) {
    const name = path.basename(filePath) || 'Unknown file';
    reportStatus(`Processing file ${name} ...`);
    logger.info(`Importing from "${filePath}"...`);
    try {
      activities.push(await readManualActivity(filePath));
    } catch (error) {
      logger.warn('Could not import FIT file %s. %O', name, error);
      const message = error instanceof Error && !('path' in error) ? error.message : 'Could not read the file.';
      failures.push({ name, message });
    }
  }

  const importedCount = activities.length > 0 ? insertNewActivities(activities) : 0;
  return { importedCount, skippedCount: activities.length - importedCount, failures };
};
