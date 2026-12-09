import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { FeatureCollection, LineString } from 'geojson';

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  garminActivityId: integer('garmin_activity_id').unique(),
  fitSha256: text('fit_sha256').unique(),
  activityType: text('activity_type').notNull(),
  activityName: text('activity_name').notNull(),
  averageSpeed: real('average_speed'),
  avgElevation: real('avg_elevation'),
  beginTimestamp: integer('begin_timestamp'),
  calories: real('calories'),
  distance: real('distance'),
  duration: real('duration'),
  locationName: text('location_name').notNull(),
  movingDuration: real('moving_duration'),
  importSource: text('import_source').notNull(),
  importedAt: text('imported_at').notNull(),
  hideActivity: integer('hide_activity', { mode: 'boolean' }).notNull().default(false),
  routeGeoJson: text('route_geojson', { mode: 'json' }).$type<FeatureCollection<LineString>>(),
});
