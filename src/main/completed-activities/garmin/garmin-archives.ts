import AdmZip from 'adm-zip';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getGarminArchivePath } from '../../utils/paths';
import type { GarminActivity } from './garmin-activity.schema';
import type { NewCompletedActivity } from '../completed-activities.repository.mts';
import { readFitActivity, summarizeFitFiles } from '../fit-activity-reader';

const readActivityFromArchive = async (archivePath: string) => {
  try {
    const archive = new AdmZip(await readFile(archivePath));
    const fitEntries = archive.getEntries().filter((entry) => !entry.isDirectory && /\.fit$/i.test(entry.entryName));
    if (fitEntries.length === 0) throw new Error('Archive does not contain a FIT file.');

    return summarizeFitFiles(fitEntries.map((entry) => readFitActivity(entry.getData())));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read Garmin archive ${path.basename(archivePath)}: ${reason}`, { cause: error });
  }
};

export async function* readGarminArchives(activities: readonly GarminActivity[], reportStatus: (status: string) => void): AsyncGenerator<NewCompletedActivity> {
  for (const { activityId, activityType, ...metadata } of activities) {
    reportStatus(`Reading Garmin activity ${activityId} ...`);
    const fit = await readActivityFromArchive(getGarminArchivePath(activityId));
    yield {
      ...metadata,
      ...fit,
      garminActivityId: activityId,
      activityType: activityType.typeKey,
      elevationGain: fit.elevationGain ?? metadata.elevationGain,
      importSource: 'garmin',
    };
  }
}
