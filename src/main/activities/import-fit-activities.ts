import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import type { ManualImportResult } from '../../shared/types/desktop-api';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { insertNewActivities, type NewActivity } from './activities.repository.mts';
import { getFitMetrics, readFitActivity, sumFitValues } from './fit-activity-reader';

const decompress = promisify(gunzip);

const readManualActivity = async (filePath: string): Promise<NewActivity> => {
  if (!/\.fit(?:\.gz)?$/i.test(filePath)) throw new Error('Choose a .fit or .fit.gz file.');

  const file = await readFile(filePath);
  const data = /\.gz$/i.test(filePath) ? await decompress(file) : file;
  const fit = readFitActivity(data);
  const { sessions, features, firstRecordTime } = fit;
  if (sessions.length === 0) throw new Error('The FIT file has no activity session.');

  const startTimes = sessions.flatMap(({ startTime }) => (startTime instanceof Date && Number.isFinite(startTime.getTime()) ? [startTime.getTime()] : []));
  const recordTimestamp = firstRecordTime instanceof Date ? firstRecordTime.getTime() : NaN;
  const beginTimestamp = startTimes.length > 0 ? Math.min(...startTimes) : Number.isFinite(recordTimestamp) ? recordTimestamp : null;
  const sport: unknown = sessions[0].sport;
  const activityType = sessions.length > 1 ? 'multisport' : typeof sport === 'string' ? sport : 'unknown';
  const sportLabel = activityType.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^[a-z]/, (letter) => letter.toUpperCase());

  return {
    ...getFitMetrics([fit]),
    fitSha256: createHash('sha256').update(data).digest('hex'),
    importSource: 'fit-import',
    activityName: `Fit Import (${sportLabel})`,
    activityType,
    locationName: '',
    beginTimestamp,
    elevationGain: sumFitValues(sessions.map(({ totalAscent }) => totalAscent)),
    distance: sumFitValues(sessions.map(({ totalDistance }) => totalDistance)),
    duration: sumFitValues(sessions.map(({ totalElapsedTime, totalTimerTime }) => totalElapsedTime ?? totalTimerTime)),
    movingDuration: sumFitValues(sessions.map(({ totalMovingTime }) => totalMovingTime)),
    calories: sumFitValues(sessions.map(({ totalCalories }) => totalCalories)),
    averageSpeed: sessions.length === 1 ? (sessions[0].enhancedAvgSpeed ?? sessions[0].avgSpeed) : null,
    avgElevation: sessions.length === 1 ? (sessions[0].enhancedAvgAltitude ?? sessions[0].avgAltitude) : null,
    route: { type: 'FeatureCollection', features },
  };
};

export const importFitActivities = async (db: PgliteDatabase, filePaths: readonly string[], reportStatus: (status: string) => void): Promise<ManualImportResult> => {
  const failures: ManualImportResult['failures'] = [];

  async function* readFiles() {
    for (const filePath of filePaths) {
      const name = path.basename(filePath) || 'Unknown file';
      reportStatus(`Processing file ${name} ...`);
      try {
        yield await readManualActivity(filePath);
      } catch (error) {
        const message = error instanceof Error && !('path' in error) ? error.message : 'Could not read the file.';
        failures.push({ name, message });
      }
    }
  }
  const importedCount = await insertNewActivities(db, readFiles());
  return { importedCount, skippedCount: filePaths.length - failures.length - importedCount, failures };
};
