import { blob, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  garminActivityId: integer('garmin_activity_id').unique(),
  fitSha256: text('fit_sha256').unique(),
  activityType: text('activity_type').notNull(),
  activityName: text('activity_name').notNull(),
  averageSpeed: real('average_speed'),
  avgElevation: real('avg_elevation'),
  elevationGain: real('elevation_gain'),
  beginTimestamp: integer('begin_timestamp'),
  calories: real('calories'),
  distance: real('distance'),
  duration: real('duration'),
  locationName: text('location_name').notNull(),
  movingDuration: real('moving_duration'),
  importSource: text('import_source').notNull(),
  importedAt: text('imported_at').notNull(),
  hideActivity: integer('hide_activity', { mode: 'boolean' }).notNull().default(false),
  routeGeoJson: blob('route_geojson', { mode: 'buffer' }),
  routeGeoJsonSimplified: blob('route_geojson_simplified', { mode: 'buffer' }),
});
