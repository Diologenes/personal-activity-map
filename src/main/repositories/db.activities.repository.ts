import { desc, eq, isNotNull } from 'drizzle-orm';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import type { GarminActivityWithRoute } from '../../shared/schemas/garmin-activity.schema';
import type { ActivityWithRouteJson } from '../../shared/types/activity-list-item';
import type { ActivityRoute } from '../../shared/types/activity-route';
import { getDatabase } from '../db/database';
import { activities as activitiesTable } from '../db/schema';
import { logger } from '../utils/logger';

const routeCompressionOptions = { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } };

export type NewActivity = Omit<typeof activitiesTable.$inferInsert, 'id' | 'importedAt' | 'routeGeoJson'> & {
  routeGeoJson?: ActivityRoute | null;
};

export const getExistingGarminActivityIds = (): Set<number> => {
  const rows = getDatabase().select({ garminActivityId: activitiesTable.garminActivityId }).from(activitiesTable).where(isNotNull(activitiesTable.garminActivityId)).all();
  return new Set(rows.map(({ garminActivityId }) => garminActivityId).filter((id) => id !== null));
};

export const insertNewActivities = (activities: readonly NewActivity[]): number => {
  const db = getDatabase();
  const importedAt = new Date().toISOString();

  return db.transaction((transaction) => {
    let inserted = 0;

    for (const { routeGeoJson, ...activity } of activities) {
      const result = transaction
        .insert(activitiesTable)
        .values({
          ...activity,
          importedAt,
          routeGeoJson: routeGeoJson == null ? null : brotliCompressSync(JSON.stringify(routeGeoJson), routeCompressionOptions),
        })
        .onConflictDoNothing()
        .run();

      inserted += result.changes;
    }

    return inserted;
  });
};

export const insertNewGarminActivities = (activities: readonly GarminActivityWithRoute[]): number =>
  insertNewActivities(
    activities.map((activity) => ({
      garminActivityId: activity.activityId,
      activityType: activity.activityType.typeKey,
      activityName: activity.activityName,
      averageSpeed: activity.averageSpeed ?? null,
      avgElevation: activity.avgElevation ?? null,
      beginTimestamp: activity.beginTimestamp ?? null,
      calories: activity.calories ?? null,
      distance: activity.distance ?? null,
      duration: activity.duration ?? null,
      locationName: activity.locationName,
      movingDuration: activity.movingDuration ?? null,
      routeGeoJson: activity.routeGeoJson,
      importSource: 'garmin',
    })),
  );

export const getActivityList = (): ActivityWithRouteJson[] =>
  getDatabase()
    .select({
      importSource: activitiesTable.importSource,
      id: activitiesTable.id,
      activityType: activitiesTable.activityType,
      activityName: activitiesTable.activityName,
      beginTimestamp: activitiesTable.beginTimestamp,
      distance: activitiesTable.distance,
      duration: activitiesTable.duration,
      locationName: activitiesTable.locationName,
      hideActivity: activitiesTable.hideActivity,
      compressedRoute: activitiesTable.routeGeoJson,
    })
    .from(activitiesTable)
    .orderBy(desc(activitiesTable.beginTimestamp))
    .all()
    .map(({ compressedRoute, ...activity }) => {
      try {
        const routeGeoJson = compressedRoute === null ? null : brotliDecompressSync(compressedRoute).toString('utf8');
        return { ...activity, routeGeoJson };
      } catch (error) {
        logger.warn('Could not decompress route for activity %s. %O', activity.id, error);
        return { ...activity, routeGeoJson: null };
      }
    });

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
