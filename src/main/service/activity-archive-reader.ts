import AdmZip from 'adm-zip';
import type { FeatureCollection, LineString } from 'geojson';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { readFitActivity } from './fit-activity-reader';

export const readActivityRouteFromArchive = async (archivePath: string): Promise<FeatureCollection<LineString> | null> => {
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
