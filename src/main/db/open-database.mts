import { PGlite } from '@electric-sql/pglite';
import { postgis } from '@electric-sql/pglite-postgis';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { mkdir } from 'node:fs/promises';

export async function openDatabase(dataDir: string, migrationsFolder: string) {
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const client = await PGlite.create({ dataDir, extensions: { postgis } });
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder });
    return db;
  } catch (error) {
    await client.close();
    throw error;
  }
}
