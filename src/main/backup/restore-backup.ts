import { openAsBlob } from 'node:fs';
import { BlobReader, TextWriter, ZipReader, type Entry } from '@zip.js/zip.js';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { restoreActivity } from './backup.repository';
import { formatVersion, manifestSchema, maxActivityBytes } from './backup.schema';

async function readJson(entry: Entry, limit: number): Promise<unknown> {
  if (entry.directory || entry.uncompressedSize > limit) throw new Error('Invalid backup entry');
  return JSON.parse(await entry.getData(new TextWriter(), { checkSignature: true }));
}

export async function restoreBackup(db: PgliteDatabase, path: string, currentVersion: string, acceptedVersion?: string) {
  const zip = new ZipReader(new BlobReader(await openAsBlob(path)), { useWebWorkers: false });
  try {
    const entries = await zip.getEntries();
    const manifest = entries.find((entry) => entry.filename === 'manifest.json');
    if (!manifest) throw new Error('Missing backup manifest');
    const data = await readJson(manifest, 64 * 1024);
    if (!data || typeof data !== 'object' || !('formatVersion' in data) || data.formatVersion !== formatVersion) {
      return { status: 'incompatible' } as const;
    }
    const { appVersion, activities } = manifestSchema.parse(data);
    if (appVersion !== currentVersion && appVersion !== acceptedVersion) {
      return { status: 'warning', appVersion, currentVersion } as const;
    }

    const files = entries.filter((entry) => entry !== manifest);
    const names = new Set(files.map((entry) => entry.filename));
    if (
      names.size !== files.length ||
      files.length !== activities.completed + activities.planned ||
      files.filter((entry) => entry.filename.startsWith('planned/')).length !== activities.planned
    ) {
      throw new Error('Backup contents do not match manifest');
    }

    return await db.transaction(async (tx) => {
      let restored = 0;
      for (const entry of files) {
        const activity = await readJson(entry, maxActivityBytes);
        const result = await restoreActivity(tx, entry.filename, activity);
        restored += result.affectedRows ?? 0;
      }
      return { status: 'restored', restored, skipped: files.length - restored } as const;
    });
  } finally {
    await zip.close();
  }
}
