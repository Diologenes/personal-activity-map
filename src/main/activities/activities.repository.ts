import { desc, eq, isNotNull } from 'drizzle-orm';
import { brotliDecompressSync } from 'node:zlib';
import type { ActivityWithRouteJson } from '../../shared/types/activity-list-item';
import { getDatabase } from '../db/database';
import { activities as activitiesTable } from '../db/schema';
import { logger } from '../utils/logger';

export type NewActivity = Omit<typeof activitiesTable.$inferInsert, 'id' | 'importedAt'>;

export const getExistingGarminActivityIds = (): Set<number> => {
  const rows = getDatabase().select({ garminActivityId: activitiesTable.garminActivityId }).from(activitiesTable).where(isNotNull(activitiesTable.garminActivityId)).all();
  return new Set(rows.map(({ garminActivityId }) => garminActivityId).filter((id) => id !== null));
};

export const insertNewActivities = (activities: readonly NewActivity[]): number => {
  const db = getDatabase();
  const importedAt = new Date().toISOString();

  return db.transaction((transaction) => {
    let inserted = 0;

    for (const activity of activities) {
      const result = transaction
        .insert(activitiesTable)
        .values({ ...activity, importedAt })
        .onConflictDoNothing()
        .run();
      inserted += result.changes;
    }

    return inserted;
  });
};

export const getActivityList = (): ActivityWithRouteJson[] =>
  getDatabase()
    .select({
      importSource: activitiesTable.importSource,
      id: activitiesTable.id,
      activityType: activitiesTable.activityType,
      activityName: activitiesTable.activityName,
      beginTimestamp: activitiesTable.beginTimestamp,
      distance: activitiesTable.distance,
      averageSpeed: activitiesTable.averageSpeed,
      avgHeartRate: activitiesTable.avgHeartRate,
      maxHeartRate: activitiesTable.maxHeartRate,
      calories: activitiesTable.calories,
      deviceManufacturer: activitiesTable.deviceManufacturer,
      deviceName: activitiesTable.deviceName,
      elevationGain: activitiesTable.elevationGain,
      duration: activitiesTable.duration,
      locationName: activitiesTable.locationName,
      hideActivity: activitiesTable.hideActivity,
      compressedRoute: activitiesTable.routeGeoJsonSimplified,
    })
    .from(activitiesTable)
    .orderBy(desc(activitiesTable.beginTimestamp))
    .all()
    .map(({ compressedRoute, ...activity }) => {
      try {
        const simplifiedRoute = compressedRoute === null ? null : brotliDecompressSync(compressedRoute).toString('utf8');
        return { ...activity, simplifiedRoute };
      } catch (error) {
        logger.warn('Could not decompress route for activity %s. %O', activity.id, error);
        return { ...activity, simplifiedRoute: null };
      }
    });

export const getActivityRoute = (id: number): string | null => {
  const row = getDatabase().select({ route: activitiesTable.routeGeoJson }).from(activitiesTable).where(eq(activitiesTable.id, id)).get();
  return row?.route ? brotliDecompressSync(row.route).toString('utf8') : null;
};

export const getGarminActivityId = (id: number): number | null =>
  getDatabase().select({ garminActivityId: activitiesTable.garminActivityId }).from(activitiesTable).where(eq(activitiesTable.id, id)).get()?.garminActivityId ?? null;

export const setActivityHidden = (id: number, hideActivity: boolean): void => {
  getDatabase().update(activitiesTable).set({ hideActivity }).where(eq(activitiesTable.id, id)).run();
};

export const deleteActivity = (id: number): void => {
  getDatabase().delete(activitiesTable).where(eq(activitiesTable.id, id)).run();
};

export const deleteAllActivities = (): void => {
  getDatabase().delete(activitiesTable).run();
};
