import { app } from 'electron';
import { join } from 'node:path';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { getLocalDataDirectory, getMigrationsDirectory } from '../utils/paths';
import { openDatabase } from './open-database.mts';

const databaseDirectory = join(getLocalDataDirectory(), 'pglite');
let database: Awaited<ReturnType<typeof openDatabase>> | undefined;
let pending = Promise.resolve();
let closing = false;

// Reuse one PGlite connection and let each operation finish before starting the next.
export function withDatabase<T>(operation: (db: PgliteDatabase) => Promise<T>): Promise<T> {
  if (closing) return Promise.reject(new Error('Database is closing.'));
  const result = pending.then(async () => {
    database ??= await openDatabase(databaseDirectory, getMigrationsDirectory());
    return operation(database);
  });
  // The caller receives the error, but a failed operation must not block later requests.
  pending = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function closeConnection() {
  await pending;
  await database?.$client.close();
  database = undefined;
}

export async function resetAndQuit(removeData: (databaseDirectory: string) => Promise<void>) {
  if (closing) throw new Error('Database is closing.');
  closing = true;
  try {
    await closeConnection();
    await removeData(databaseDirectory);
  } finally {
    closing = false;
  }
  app.quit();
}

app.on('before-quit', async function closeDatabase(event) {
  event.preventDefault();
  if (closing) return;
  closing = true;
  try {
    await closeConnection();
  } catch (error) {
    console.error('Could not close the activity database. %O', error);
  } finally {
    app.off('before-quit', closeDatabase);
    app.quit();
  }
});
