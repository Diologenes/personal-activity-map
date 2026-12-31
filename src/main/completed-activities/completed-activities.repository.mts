import { eq, isNotNull, sql } from 'drizzle-orm';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import type { MultiLineString } from 'geojson';
import type { CompletedActivityWithRouteJson } from '../../shared/types/completed-activity-list-item';
import type { CompletedActivityRoute, UniqueSections } from '../../shared/types/completed-activity-route';
import { completedActivities, completedActivityRouteParts } from '../db/schema.mts';

export type NewCompletedActivity = Omit<typeof completedActivities.$inferInsert, 'id' | 'importedAt' | 'route' | 'measurements'> & { route: CompletedActivityRoute | null };

// Tracks can omit elevation at individual points. A PostGIS geometry has a fixed
// dimension, so store height with the other nullable per-point measurements.
function toRow({ route, ...activity }: NewCompletedActivity) {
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

export function insertNewCompletedActivities(db: PgliteDatabase, source: Iterable<NewCompletedActivity> | AsyncIterable<NewCompletedActivity>) {
  return db.transaction(async (tx) => {
    let count = 0;
    for await (const activity of source) {
      const result = await tx.insert(completedActivities).values(toRow(activity)).onConflictDoNothing();
      count += result.affectedRows ?? 0;
    }
    return count;
  });
}

export async function getExistingGarminActivityIds(db: PgliteDatabase) {
  const rows = await db.select({ id: completedActivities.garminActivityId }).from(completedActivities).where(isNotNull(completedActivities.garminActivityId));
  return new Set(rows.map(({ id }) => id).filter((id) => id !== null));
}

export async function getCompletedActivityList(db: PgliteDatabase): Promise<CompletedActivityWithRouteJson[]> {
  return db
    .select({
      importSource: completedActivities.importSource,
      id: completedActivities.id,
      activityType: completedActivities.activityType,
      activityName: completedActivities.activityName,
      beginTimestamp: completedActivities.beginTimestamp,
      distance: completedActivities.distance,
      averageSpeed: completedActivities.averageSpeed,
      avgHeartRate: completedActivities.avgHeartRate,
      maxHeartRate: completedActivities.maxHeartRate,
      calories: completedActivities.calories,
      deviceManufacturer: completedActivities.deviceManufacturer,
      deviceName: completedActivities.deviceName,
      elevationGain: completedActivities.elevationGain,
      duration: completedActivities.duration,
      locationName: completedActivities.locationName,
      hideActivity: completedActivities.hideActivity,
      simplifiedRoute: sql<string | null>`ST_AsGeoJSON(${completedActivities.preview})`,
    })
    .from(completedActivities)
    .orderBy(sql`${completedActivities.beginTimestamp} DESC NULLS LAST`, completedActivities.id);
}

export async function getCompletedActivityRoute(db: PgliteDatabase, id: number): Promise<CompletedActivityRoute | null> {
  const [row] = await db
    .select({
      route: sql<string | null>`ST_AsGeoJSON(${completedActivities.route}, 15)`,
      measurements: completedActivities.measurements,
    })
    .from(completedActivities)
    .where(eq(completedActivities.id, id));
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
  const [row] = await db.select({ garminActivityId: completedActivities.garminActivityId }).from(completedActivities).where(eq(completedActivities.id, id));
  return row?.garminActivityId ?? null;
}

export async function setCompletedActivityHidden(db: PgliteDatabase, id: number, hideActivity: boolean) {
  await db.update(completedActivities).set({ hideActivity }).where(eq(completedActivities.id, id));
}

export async function deleteCompletedActivity(db: PgliteDatabase, id: number) {
  await db.delete(completedActivities).where(eq(completedActivities.id, id));
}

export async function deleteAllCompletedActivities(db: PgliteDatabase) {
  await db.execute(sql`TRUNCATE TABLE ${completedActivityRouteParts}, ${completedActivities}`);
}

export async function getUniqueSections(db: PgliteDatabase, id: number): Promise<UniqueSections> {
  const { rows } = await db.execute<UniqueSections>(sql`SELECT * FROM unique_sections(${id})`);
  return rows[0];
}
