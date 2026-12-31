import { hash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import type { FileImportResult } from '../../shared/types/completed-activity-import';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { insertNewCompletedActivities, type NewCompletedActivity } from './completed-activities.repository.mts';
import { ActivityFileError } from './activity-file-error.ts';
import { readFitFile } from './fit-activity-reader.ts';
import { readGpxFile } from './gpx-activity-reader.ts';

const decompress = promisify(gunzip);

async function readFileContents(filePath: string, compressed: boolean) {
  const file = await readFile(filePath);
  if (!compressed) return file;
  try {
    return await decompress(file);
  } catch {
    throw new ActivityFileError('invalid-gzip');
  }
}

async function readActivityFile(filePath: string, name: string): Promise<NewCompletedActivity> {
  const match = /\.(fit|gpx)(\.gz)?$/i.exec(name);
  if (!match) throw new ActivityFileError('unsupported-file');

  const [, format, gzip] = match;
  const data = await readFileContents(filePath, !!gzip);
  const activity = format.toLowerCase() === 'fit' ? readFitFile(data) : readGpxFile(data, name.slice(0, match.index));
  return { ...activity, fileSha256: hash('sha256', data) };
}

export const importActivityFiles = async (db: PgliteDatabase, filePaths: readonly string[], reportStatus: (fileName: string) => void): Promise<FileImportResult> => {
  const failures: FileImportResult['failures'] = [];

  async function* readFiles() {
    for (const filePath of filePaths) {
      const name = path.basename(filePath) || 'Unknown file';
      reportStatus(name);
      try {
        yield await readActivityFile(filePath, name);
      } catch (error) {
        failures.push({ name, code: error instanceof ActivityFileError ? error.code : 'read-failed' });
      }
    }
  }
  const importedCount = await insertNewCompletedActivities(db, readFiles());
  return { importedCount, skippedCount: filePaths.length - failures.length - importedCount, failures };
};
