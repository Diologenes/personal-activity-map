import { eq, isNotNull, sql } from 'drizzle-orm';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import type { MultiLineString } from 'geojson';
import type { ActivityWithRouteJson } from '../../shared/types/activity-list-item';
import type { ActivityRoute, UniqueSections } from '../../shared/types/activity-route';
import { activities, routeParts } from '../db/schema.mts';

export type NewActivity = Omit<typeof activities.$inferInsert, 'id' | 'importedAt' | 'route' | 'measurements'> & { route: ActivityRoute | null };

// Tracks can omit elevation at individual points. A PostGIS geometry has a fixed
// dimension, so store height with the other nullable per-point measurements.
function toRow({ route, ...activity }: NewActivity) {
  if (!route?.features.length) return activity;
  const geometry: MultiLineString = {
    type: 'MultiLineString',
    coordinates: route.features.map(({ geometry }) => geometry.coordinates.map(([lng, lat]) => [lng, lat])),
  };
  return {
    ...activity,
    route: sql`ST_GeomFromGeoJSON(${JSON.stringify(geometry)}::text)`,
    measurements: route.features.map(({ geometry, properties }) => ({ ...properties, elevations: geometry.coordinates.map((point) => point[2] ?? null) })),
  };
}

export function insertNewActivities(db: PgliteDatabase, source: Iterable<NewActivity> | AsyncIterable<NewActivity>) {
  return db.transaction(async (tx) => {
    let count = 0;
    for await (const activity of source) {
      const result = await tx.insert(activities).values(toRow(activity)).onConflictDoNothing();
      count += result.affectedRows ?? 0;
    }
    return count;
  });
}

export async function getExistingGarminActivityIds(db: PgliteDatabase) {
  const rows = await db.select({ id: activities.garminActivityId }).from(activities).where(isNotNull(activities.garminActivityId));
  return new Set(rows.map(({ id }) => id).filter((id) => id !== null));
}

export async function getActivityList(db: PgliteDatabase): Promise<ActivityWithRouteJson[]> {
  return db
    .select({
      importSource: activities.importSource,
      id: activities.id,
      activityType: activities.activityType,
      activityName: activities.activityName,
      beginTimestamp: activities.beginTimestamp,
      distance: activities.distance,
      averageSpeed: activities.averageSpeed,
      avgHeartRate: activities.avgHeartRate,
      maxHeartRate: activities.maxHeartRate,
      calories: activities.calories,
      deviceManufacturer: activities.deviceManufacturer,
      deviceName: activities.deviceName,
      elevationGain: activities.elevationGain,
      duration: activities.duration,
      locationName: activities.locationName,
      hideActivity: activities.hideActivity,
      simplifiedRoute: sql<string | null>`ST_AsGeoJSON(${activities.preview})`,
    })
    .from(activities)
    .orderBy(sql`${activities.beginTimestamp} DESC NULLS LAST`, activities.id);
}

export async function getActivityRoute(db: PgliteDatabase, id: number): Promise<ActivityRoute | null> {
  const [row] = await db
    .select({
      route: sql<string | null>`ST_AsGeoJSON(${activities.route}, 15)`,
      measurements: activities.measurements,
    })
    .from(activities)
    .where(eq(activities.id, id));
  if (!row?.route || !row.measurements) return null;
  const track: MultiLineString = JSON.parse(row.route);
  const measurements = row.measurements;
  return {
    type: 'FeatureCollection',
    features: track.coordinates.map((coordinates, leg) => {
      const { elevations, ...properties } = measurements[leg];
      coordinates.forEach((point, index) => {
        const height = elevations[index];
        if (height != null) point.push(height);
      });
      return { type: 'Feature', geometry: { type: 'LineString', coordinates }, properties };
    }),
  };
}

export async function getGarminActivityId(db: PgliteDatabase, id: number) {
  const [row] = await db.select({ garminActivityId: activities.garminActivityId }).from(activities).where(eq(activities.id, id));
  return row?.garminActivityId ?? null;
}

export async function setActivityHidden(db: PgliteDatabase, id: number, hideActivity: boolean) {
  await db.update(activities).set({ hideActivity }).where(eq(activities.id, id));
}

export async function deleteActivity(db: PgliteDatabase, id: number) {
  await db.delete(activities).where(eq(activities.id, id));
}

export async function deleteAllActivities(db: PgliteDatabase) {
  await db.execute(sql`TRUNCATE TABLE ${routeParts}, ${activities}`);
}

export async function getUniqueSections(db: PgliteDatabase, id: number): Promise<UniqueSections> {
  const { rows } = await db.execute<UniqueSections>(sql`SELECT * FROM unique_sections(${id})`);
  return rows[0];
}
