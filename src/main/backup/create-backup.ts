import { randomUUID } from 'node:crypto';
import { open, rename, rm } from 'node:fs/promises';
import { TextReader, ZipWriter } from '@zip.js/zip.js';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import type { BackupSelection } from '../../shared/types/backup';
import { activityCounts, readActivities } from './backup.repository';
import { formatVersion, maxActivityBytes } from './backup.schema';

const kinds = ['completed', 'planned'] as const;

export function backupFilename(selection: BackupSelection, now = new Date()) {
  const categories = kinds.filter((kind) => selection[kind]).join('-');
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-');
  return `Waypoints-Backup-${categories}-${day}.waypoints`;
}

async function writeArchive(path: string, write: (zip: ZipWriter<unknown>) => Promise<void>) {
  const output = await open(path, 'wx', 0o600);
  try {
    const stream = new WritableStream<Uint8Array>({ write: (chunk) => output.writeFile(chunk) });
    const zip = new ZipWriter(stream, { useWebWorkers: false });
    await write(zip);
    await zip.close();
  } finally {
    await output.close();
  }
}

export async function createBackup(db: PgliteDatabase, path: string, selection: BackupSelection, appVersion: string) {
  const counts = await activityCounts(db);
  const activities = { completed: selection.completed ? counts.completed : 0, planned: selection.planned ? counts.planned : 0 };
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeArchive(temporary, async (zip) => {
      const manifest = { formatVersion, appVersion, createdAt: new Date().toISOString(), activities };
      await zip.add('manifest.json', new TextReader(JSON.stringify(manifest)));
      for (const kind of kinds) {
        if (!activities[kind]) continue;
        for await (const row of readActivities(db, kind)) {
          const json = JSON.stringify(row);
          if (Buffer.byteLength(json) > maxActivityBytes) throw new Error('Activity exceeds backup size limit');
          await zip.add(`${kind}/${row.id}.json`, new TextReader(json));
        }
      }
    });
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}
