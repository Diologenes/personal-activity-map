import { app } from 'electron';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { sql } from 'drizzle-orm';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { getLocalDataDirectory, getMigrationsDirectory } from '../utils/paths';
import * as schema from './schema';

let database: BetterSQLite3Database<typeof schema> | undefined;
let sqlite: Database.Database | undefined;

export const getDatabase = (): BetterSQLite3Database<typeof schema> => {
  if (database) return database;

  const dataDirectory = getLocalDataDirectory();
  mkdirSync(dataDirectory, { recursive: true });
  const databasePath = path.join(dataDirectory, 'db.sqlite');
  const connection = new Database(databasePath);
  const db = drizzle(connection, { schema });
  const migrationsFolder = getMigrationsDirectory();

  try {
    connection.pragma('journal_mode = WAL');
    migrate(db, { migrationsFolder });
  } catch (error) {
    connection.close();
    throw error;
  }

  sqlite = connection;
  database = db;
  return db;
};

export const compactDatabase = (): void => {
  const db = getDatabase();

  // Deleting rows frees pages for reuse. VACUUM rebuilds the database to reclaim that disk space.
  db.run(sql`VACUUM`);

  // In WAL mode, checkpoint the changes back to db.sqlite and truncate the write-ahead log.
  const checkpoint = db.get<{ busy: number }>(sql`PRAGMA wal_checkpoint(TRUNCATE)`);

  // A busy result means a lock prevented SQLite from completing the checkpoint or truncation.
  if (checkpoint?.busy) throw new Error('Database checkpoint is busy.');
};

app.on('before-quit', () => {
  sqlite?.close();
  sqlite = undefined;
  database = undefined;
});
