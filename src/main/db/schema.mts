import { sql } from 'drizzle-orm';
import { bigint, boolean, customType, foreignKey, doublePrecision, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import type { RouteMeasurements } from '../../shared/types/completed-activity-route';
import type { Drive, DriveParams, PlannedActivityPlan } from '../../shared/types/planning';

// One recording leg's timestamps, speeds and heart rates, plus elevation in metres.
// A missing reading stays null so later values still line up with the GPS points.
type StoredMeasurements = RouteMeasurements & { elevations: (number | null)[] };

// Each line contains GPS coordinates as [longitude, latitude] in decimal degrees.
// SRID 4326 identifies the standard GPS coordinate system (WGS 84).
// Separate lines keep the map from drawing a connection across a recording pause.
const track = customType<{ data: string }>({ dataType: () => 'geometry(MultiLineString,4326)' });

export const completedActivities = pgTable('completed_activities', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  garminActivityId: bigint('garmin_activity_id', { mode: 'number' }).unique(),
  fileSha256: text('file_sha256').unique(),
  activityType: text('activity_type').notNull(),
  activityName: text('activity_name').notNull(),
  averageSpeed: doublePrecision('average_speed'),
  maxSpeed: doublePrecision('max_speed'),
  avgHeartRate: integer('avg_heart_rate'),
  maxHeartRate: integer('max_heart_rate'),
  deviceManufacturer: text('device_manufacturer'),
  deviceName: text('device_name'),
  avgElevation: doublePrecision('avg_elevation'),
  elevationGain: doublePrecision('elevation_gain'),
  beginTimestamp: bigint('begin_timestamp', { mode: 'number' }),
  calories: doublePrecision('calories'),
  distance: doublePrecision('distance'),
  duration: doublePrecision('duration'),
  locationName: text('location_name').notNull(),
  movingDuration: doublePrecision('moving_duration'),
  importSource: text('import_source').notNull(),
  importedAt: timestamp('imported_at', { withTimezone: true }).defaultNow().notNull(),
  hideActivity: boolean('hide_activity').notNull().default(false),

  // Full GPS track for the detail map and unique section comparisons.
  // Activities without a GPS track leave all three fields null.
  route: track('route'),

  // One entry per line in route. For example, measurements[0].heartRates[2]
  // is the pulse at the third GPS point of the first line.
  measurements: jsonb('measurements').$type<StoredMeasurements[]>(),

  // The overview uses a fixed angular tolerance (roughly 10 m at the equator).
  // This drops intermediate points, so only route can be indexed alongside measurements.
  preview: track('preview').generatedAlwaysAs(sql`simplify_route(route)`),
});

// Maintained by the index_completed_activity_route_parts trigger. Each row covers up to 64 GPS edges.
const completedActivityRoutePart = customType<{ data: string }>({ dataType: () => 'geography(LineString,4326)' });
export const completedActivityRouteParts = pgTable(
  'completed_activity_route_parts',
  {
    activityId: integer('activity_id').notNull(),
    path: completedActivityRoutePart('path').notNull(),
  },
  (table) => [
    foreignKey({ name: 'completed_activity_route_parts_activity_fk', columns: [table.activityId], foreignColumns: [completedActivities.id] }).onDelete('cascade'),
    index('completed_activity_route_parts_activity_idx').on(table.activityId),
    index('completed_activity_route_parts_gist').using('gist', table.path),
  ],
);

export const plannedActivities = pgTable('planned_activities', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: text('name').notNull(),
  creator: text('creator').default('Waypoints').notNull(),
  locationName: text('location_name'),
  meters: doublePrecision('meters').notNull(),
  speed: doublePrecision('speed').notNull(),
  elevationGain: integer('elevation_gain'),
  plan: jsonb('plan').$type<Pick<PlannedActivityPlan, 'points' | 'segments' | 'profile'>>().notNull(),
  driveParams: jsonb('drive_params').$type<DriveParams>(),
  drive: jsonb('drive').$type<Drive>(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => sql`now()`),
});
