import { eq, getTableColumns, sql } from 'drizzle-orm';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import { completedActivities, plannedActivities } from '../db/schema.mts';
import { completedSchema, plannedSchema } from './backup.schema';

export async function activityCounts(db: PgliteDatabase) {
  return { completed: await db.$count(completedActivities), planned: await db.$count(plannedActivities) };
}

// Fetch only IDs up front. A single full track can contain thousands of measurements.
export async function* readActivities(db: PgliteDatabase, kind: 'completed' | 'planned') {
  const table = kind === 'completed' ? completedActivities : plannedActivities;
  const ids = await db.select({ id: table.id }).from(table);
  for (const { id } of ids) {
    if (kind === 'planned') {
      const [row] = await db
        .select({
          ...getTableColumns(plannedActivities),
          updatedAt: sql<string>`to_json(${plannedActivities.updatedAt})`,
        })
        .from(plannedActivities)
        .where(eq(plannedActivities.id, id));
      yield row;
    } else {
      const { preview: _preview, ...columns } = getTableColumns(completedActivities);
      const [row] = await db
        .select({
          ...columns,
          importedAt: sql<string>`to_json(${completedActivities.importedAt})`,
          route: sql`ST_AsGeoJSON(${completedActivities.route}, 17)::json`,
        })
        .from(completedActivities)
        .where(eq(completedActivities.id, id));
      yield row;
    }
  }
}

export async function restoreActivity(tx: Pick<PgliteDatabase, 'insert'>, filename: string, data: unknown) {
  if (filename.startsWith('planned/')) {
    const row = plannedSchema.parse(data);
    if (filename !== `planned/${row.id}.json`) throw new Error('Invalid plan filename');
    return tx
      .insert(plannedActivities)
      .values({ ...row, updatedAt: sql`${row.updatedAt}::timestamptz` })
      .onConflictDoNothing();
  }

  const row = completedSchema.parse(data);
  if (filename !== `completed/${row.id}.json`) throw new Error('Invalid activity filename');
  return tx
    .insert(completedActivities)
    .values({
      ...row,
      importedAt: sql`${row.importedAt}::timestamptz`,
      route: row.route && sql`ST_GeomFromGeoJSON(${JSON.stringify(row.route)}::text)`,
    })
    .onConflictDoNothing();
}
