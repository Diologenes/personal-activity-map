import { app } from 'electron';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import path from 'node:path';
import { getLocalDataDirectory } from './local-data-directory';
import * as schema from './schema';

let database: BetterSQLite3Database<typeof schema> | undefined;
let sqlite: Database.Database | undefined;

const renameLegacyDatabase = (legacyPath: string, databasePath: string): void => {
  if (existsSync(databasePath) || !existsSync(legacyPath)) return;

  try {
    const legacy = new Database(legacyPath, { fileMustExist: true });
    try {
      // Leaving WAL mode checkpoints the file and requires exclusive access.
      if (legacy.pragma('journal_mode = DELETE', { simple: true }) !== 'delete') {
        throw new Error('Could not prepare the existing database for renaming.');
      }
    } finally {
      legacy.close();
    }

    renameSync(legacyPath, databasePath);
  } catch (error) {
    // Another app instance may already have completed the rename.
    if (existsSync(legacyPath) || !existsSync(databasePath)) throw error;
  }
};

export const getDatabase = (): BetterSQLite3Database<typeof schema> => {
  if (database) return database;

  const dataDirectory = getLocalDataDirectory();
  mkdirSync(dataDirectory, { recursive: true });
  const databasePath = path.join(dataDirectory, 'db.sqlite');
  renameLegacyDatabase(path.join(dataDirectory, 'garmin-map.sqlite'), databasePath);
  const connection = new Database(databasePath);
  const db = drizzle(connection, { schema });
  const migrationsFolder = app.isPackaged ? path.join(process.resourcesPath, 'drizzle') : path.join(app.getAppPath(), 'drizzle');

  try {
    connection.pragma('journal_mode = WAL');
    migrate(db, { migrationsFolder });
    connection
      .transaction(() => {
        // Drizzle skips the initial migration when it has already been applied.
        const hideActivityColumn = connection.prepare("SELECT 1 FROM pragma_table_info('activities') WHERE name = 'hide_activity'").get();
        if (!hideActivityColumn) connection.exec('ALTER TABLE activities ADD COLUMN hide_activity INTEGER DEFAULT 0 NOT NULL');
      })
      .immediate();
  } catch (error) {
    connection.close();
    throw error;
  }

  sqlite = connection;
  database = db;
  return db;
};

app.on('before-quit', () => {
  sqlite?.close();
  sqlite = undefined;
  database = undefined;
});
