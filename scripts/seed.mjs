import { realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { encodeRoutes } from '../src/main/activities/encode-routes.mts';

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
  const { routeGeoJson, routeGeoJsonSimplified } = encodeRoutes(route);
  return [start, steps * 10, steps * 3, routeGeoJson, routeGeoJsonSimplified];
}

const file = process.env.SEED_DB || join(appDataDirectory(), 'PersonalActivityMap', 'LocalAppData', 'db.sqlite');
const db = new DatabaseSync(realpathSync(file));
try {
  const insert = db.prepare(`
    INSERT INTO activities (activity_type, activity_name, location_name, import_source, imported_at, begin_timestamp, distance, duration, route_geojson, route_geojson_simplified)
    VALUES ('running', 'Running', '', 'seed', ?, ?, ?, ?, ?, ?)
  `);
  db.exec('BEGIN');
  const importedAt = new Date().toISOString();
  for (let i = 0; i < count; i++) insert.run(importedAt, ...randomRun());
  db.exec('COMMIT');
  console.log(`Added ${count} activities to ${file}`);
} finally {
  db.close();
}
