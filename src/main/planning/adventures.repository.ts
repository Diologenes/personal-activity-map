import { desc, eq, sql } from 'drizzle-orm';
import { planDistance, planElevationGain } from '../../shared/plan-metrics';
import { plannedActivitiesPerPage, type AdventurePlan, type AdventureRoute, type AdventureSummary, type SavedAdventure } from '../../shared/types/planning';
import { withDatabase } from '../db/database';
import { adventures } from '../db/schema.mts';

export function listAdventures(page: number): Promise<{ items: AdventureSummary[]; total: number }> {
  return withDatabase(async (db) => {
    const total = await db.$count(adventures);
    // Keep coordinates and elevation samples out of the list response.
    const items = await db
      .select({
        id: adventures.id,
        name: adventures.name,
        createdAt: adventures.createdAt,
        locationName: sql<string | null>`${adventures.plan}->>'locationName'`,
        speed: sql<number>`(${adventures.plan}->>'speed')::float8`,
        meters: sql<number>`(${adventures.plan}->>'meters')::float8`,
        elevationGain: sql<number | null>`(${adventures.plan}->>'elevationGain')::integer`,
      })
      .from(adventures)
      .orderBy(desc(adventures.createdAt), desc(adventures.id))
      .limit(plannedActivitiesPerPage)
      .offset((page - 1) * plannedActivitiesPerPage);
    return { items, total };
  });
}

export function listAdventureRoutes(): Promise<AdventureRoute[]> {
  return withDatabase(async (db) =>
    db
      .select({
        id: adventures.id,
        coordinates: sql<AdventureRoute['coordinates']>`jsonb_path_query_array(${adventures.plan}, 'strict $.segments[*].geometry.coordinates')`,
      })
      .from(adventures),
  );
}

export function getAdventure(id: number): Promise<SavedAdventure | null> {
  return withDatabase(async (db) => {
    const [row] = await db.select({ id: adventures.id, name: adventures.name, plan: adventures.plan }).from(adventures).where(eq(adventures.id, id));
    return row ?? null;
  });
}

export function saveAdventure(name: string, plan: AdventurePlan, id?: number) {
  const adventure = {
    name,
    plan: { ...plan, meters: planDistance(plan.segments), elevationGain: planElevationGain(plan.segments) },
  };
  return withDatabase(async (db) => {
    const returning = { id: adventures.id };
    const [saved] =
      id === undefined
        ? await db.insert(adventures).values(adventure).returning(returning)
        : await db.update(adventures).set(adventure).where(eq(adventures.id, id)).returning(returning);
    if (!saved) throw new Error('Adventure not found');
    return saved.id;
  });
}

export function renameAdventure(id: number, name: string) {
  return withDatabase(async (db) => {
    const [saved] = await db.update(adventures).set({ name }).where(eq(adventures.id, id)).returning({ id: adventures.id });
    if (!saved) throw new Error('Adventure not found');
  });
}

export function deleteAdventure(id: number) {
  return withDatabase(async (db) => {
    await db.delete(adventures).where(eq(adventures.id, id));
  });
}
