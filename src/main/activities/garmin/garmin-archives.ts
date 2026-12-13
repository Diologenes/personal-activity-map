import AdmZip from 'adm-zip';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ActivityRoute } from '../../../shared/types/activity-route';
import { getLocalDataDirectory } from '../../utils/paths';
import { readFitActivity } from '../fit-activity-reader';

export const garminDownloadDirectory = path.join(getLocalDataDirectory(), 'garmin-downloads');
export const getGarminArchivePath = (activityId: number) => path.join(garminDownloadDirectory, `${activityId}.zip`);

export const readActivityRouteFromArchive = async (archivePath: string): Promise<ActivityRoute | null> => {
  try {
    const archive = new AdmZip(await readFile(archivePath));
    const fitEntries = archive.getEntries().filter((entry) => !entry.isDirectory && /\.fit$/i.test(entry.entryName));
    if (fitEntries.length === 0) throw new Error('Archive does not contain a FIT file.');

    const features = fitEntries.flatMap((entry) => readFitActivity(entry.getData()).features);
    return features.length > 0 ? { type: 'FeatureCollection', features } : null;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read Garmin archive ${path.basename(archivePath)}: ${reason}`, { cause: error });
  }
};
