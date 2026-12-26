import AdmZip from 'adm-zip';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ActivityRoute } from '../../../shared/types/activity-route';
import { getGarminArchivePath } from '../../utils/paths';
import type { GarminActivity } from './garmin-activity.schema';
import type { NewActivity } from '../activities.repository.mts';
import { getFitMetrics, readFitActivity, sumFitValues } from '../fit-activity-reader';

const readActivityFromArchive = async (archivePath: string) => {
  try {
    const archive = new AdmZip(await readFile(archivePath));
    const fitEntries = archive.getEntries().filter((entry) => !entry.isDirectory && /\.fit$/i.test(entry.entryName));
    if (fitEntries.length === 0) throw new Error('Archive does not contain a FIT file.');

    const files = fitEntries.map((entry) => readFitActivity(entry.getData()));
    const features = files.flatMap((file) => file.features);
    const route: ActivityRoute | null = features.length > 0 ? { type: 'FeatureCollection', features } : null;
    const elevationGain = sumFitValues(files.flatMap(({ sessions }) => sessions.map(({ totalAscent }) => totalAscent)));
    return { route, elevationGain, metrics: getFitMetrics(files) };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read Garmin archive ${path.basename(archivePath)}: ${reason}`, { cause: error });
  }
};

export async function* readGarminArchives(activities: readonly GarminActivity[], reportStatus: (status: string) => void): AsyncGenerator<NewActivity> {
  for (const activity of activities) {
    reportStatus(`Reading Garmin activity ${activity.activityId} ...`);
    const { route, elevationGain, metrics } = await readActivityFromArchive(getGarminArchivePath(activity.activityId));
    yield {
      ...metrics,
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
      elevationGain: elevationGain ?? activity.elevationGain ?? null,
      route,
      importSource: 'garmin',
    };
  }
}
