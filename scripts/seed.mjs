import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { dataDirectories } from '../src/main/utils/data-directories.mts';
import { openDatabase } from '../src/main/db/open-database.mts';
import { insertNewCompletedActivities } from '../src/main/completed-activities/completed-activities.repository.mts';

const count = Number(process.argv[2] ?? 1000);
if (!Number.isSafeInteger(count) || count < 1) throw new Error('Expected a positive activity count.');

function appDataDirectory() {
  switch (process.platform) {
    case 'darwin':
      return join(homedir(), 'Library', 'Application Support');
    case 'win32':
      return process.env.APPDATA;
    default:
      return process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
  }
}

function randomRun() {
  const steps = 400 + Math.floor(Math.random() * 1600);
  const start = Date.now() - steps * 3000 - Math.floor(Math.random() * 5 * 365 * 86400000);
  let lon = 7 + Math.random() * 7;
  let lat = 48 + Math.random() * 6;
  let heading = Math.random() * 2 * Math.PI;
  let elevation = 100;
  const coordinates = [];
  const timestamps = [];

  // Ten metres every three seconds, with occasional sharp turns.
  for (let i = 0; i <= steps; i++) {
    heading += (Math.random() - 0.5) * (Math.random() < 0.04 ? 3 : 0.18);
    lat += (10 * Math.sin(heading)) / 111320;
    lon += (10 * Math.cos(heading)) / (111320 * Math.cos((lat * Math.PI) / 180));
    elevation += Math.random() - 0.5;
    coordinates.push([+lon.toFixed(6), +lat.toFixed(6), +elevation.toFixed(1)]);
    timestamps.push(start + i * 3000);
  }

  const route = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', geometry: { type: 'LineString', coordinates }, properties: { timestamps, speeds: timestamps.map(() => 10 / 3), heartRates: timestamps.map(() => null) } },
    ],
  };
  return { activityType: 'running', activityName: 'Running', locationName: '', importSource: 'seed', beginTimestamp: start, distance: steps * 10, duration: steps * 3, route };
}

function* randomRuns() {
  for (let i = 0; i < count; i++) yield randomRun();
}

const directory = process.env.SEED_DB || join(dataDirectories(appDataDirectory()).localData, 'pglite');
const db = await openDatabase(directory, fileURLToPath(new URL('../drizzle', import.meta.url)));
try {
  const added = await insertNewCompletedActivities(db, randomRuns());
  console.log(`Added ${added} activities to ${directory}`);
} finally {
  await db.$client.close();
}
