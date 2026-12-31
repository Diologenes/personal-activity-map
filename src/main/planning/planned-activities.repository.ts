import { and, desc, eq, sql } from 'drizzle-orm';
import { planDistance, planElevationGain } from '../../shared/plan-metrics';
import {
  plannedActivitiesPerPage,
  type Drive,
  type DriveParams,
  type PlannedActivityPlan,
  type PlannedActivityRoute,
  type PlannedActivitySummary,
  type PlannedActivity,
} from '../../shared/types/planning';
import { withDatabase } from '../db/database';
import { plannedActivities } from '../db/schema.mts';

export function listPlannedActivities(page: number): Promise<{ items: PlannedActivitySummary[]; total: number }> {
  return withDatabase(async (db) => {
    const total = await db.$count(plannedActivities);
    // Keep coordinates and elevation samples out of the list response.
    const items = await db
      .select({
        id: plannedActivities.id,
        name: plannedActivities.name,
        updatedAt: plannedActivities.updatedAt,
        creator: plannedActivities.creator,
        locationName: plannedActivities.locationName,
        speed: plannedActivities.speed,
        meters: plannedActivities.meters,
        elevationGain: plannedActivities.elevationGain,
      })
      .from(plannedActivities)
      .orderBy(desc(plannedActivities.updatedAt), desc(plannedActivities.id))
      .limit(plannedActivitiesPerPage)
      .offset((page - 1) * plannedActivitiesPerPage);
    return { items, total };
  });
}

export function listPlannedActivityRoutes(): Promise<PlannedActivityRoute[]> {
  return withDatabase(async (db) =>
    db
      .select({
        id: plannedActivities.id,
        coordinates: sql<PlannedActivityRoute['coordinates']>`jsonb_path_query_array(${plannedActivities.plan}, 'strict $.segments[*].geometry.coordinates')`,
      })
      .from(plannedActivities),
  );
}

export function getPlannedActivity(id: number): Promise<PlannedActivity | null> {
  return withDatabase(async (db) => {
    const [row] = await db
      .select({
        id: plannedActivities.id,
        name: plannedActivities.name,
        plan: plannedActivities.plan,
        speed: plannedActivities.speed,
        locationName: plannedActivities.locationName,
      })
      .from(plannedActivities)
      .where(eq(plannedActivities.id, id));
    if (!row) return null;
    const { name, plan, speed, locationName } = row;
    return { id, name, plan: { ...plan, speed, locationName: locationName ?? undefined } };
  });
}

export function savePlannedActivity(name: string, plan: PlannedActivityPlan, { id, creator }: { id?: number; creator?: string }) {
  const { points, segments, profile, speed, locationName } = plan;
  const plannedActivity = {
    name,
    locationName: locationName ?? null,
    meters: planDistance(segments),
    speed,
    elevationGain: planElevationGain(segments),
    plan: { points, segments, profile },
  };
  return withDatabase(async (db) => {
    const returning = { id: plannedActivities.id };
    const [saved] =
      id === undefined
        ? await db
            .insert(plannedActivities)
            .values({ ...plannedActivity, creator })
            .returning(returning)
        : await db.update(plannedActivities).set(plannedActivity).where(eq(plannedActivities.id, id)).returning(returning);
    if (!saved) throw new Error('Adventure not found');
    return saved.id;
  });
}

export function getCachedDrive(id: number, params: DriveParams): Promise<Drive | null> {
  return withDatabase(async (db) => {
    const [row] = await db
      .select({ drive: plannedActivities.drive })
      .from(plannedActivities)
      .where(and(eq(plannedActivities.id, id), eq(plannedActivities.driveParams, params)));
    return row?.drive ?? null;
  });
}

export function cacheDrive(id: number, params: DriveParams, drive: Drive) {
  return withDatabase(async (db) => {
    // A calculation can finish after the user has saved a different start.
    await db
      .update(plannedActivities)
      .set({ driveParams: params, drive, updatedAt: sql`${plannedActivities.updatedAt}` })
      .where(and(eq(plannedActivities.id, id), sql`${plannedActivities.plan}->'points'->0 = ${JSON.stringify(params.start)}::jsonb`));
  });
}

export function renamePlannedActivity(id: number, name: string) {
  return withDatabase(async (db) => {
    const [saved] = await db.update(plannedActivities).set({ name }).where(eq(plannedActivities.id, id)).returning({ id: plannedActivities.id });
    if (!saved) throw new Error('Adventure not found');
  });
}

export function deletePlannedActivity(id: number) {
  return withDatabase(async (db) => {
    await db.delete(plannedActivities).where(eq(plannedActivities.id, id));
  });
}
