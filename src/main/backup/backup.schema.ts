import { z } from 'zod';
import { PlannedActivityPlanSchema, WaypointSchema } from '../../shared/schemas/planning.schema';
import { driveParamsSchema, driveSchema } from '../planning/drive.schema';

export const formatVersion = 1;
export const maxActivityBytes = 128 * 1024 * 1024;
export const manifestSchema = z.object({
  formatVersion: z.literal(formatVersion),
  appVersion: z.string().min(1),
  createdAt: z.iso.datetime(),
  activities: z.object({ completed: z.int().nonnegative(), planned: z.int().nonnegative() }),
});

const timestamp = z.iso.datetime({ offset: true });
export const plannedSchema = z
  .object({
    id: z.uuidv4(),
    name: z.string(),
    creator: z.string(),
    locationName: z.string().nullable(),
    meters: z.number(),
    speed: z.number(),
    elevationGain: z.int().nullable(),
    plan: z.object({
      points: PlannedActivityPlanSchema.shape.points,
      profile: PlannedActivityPlanSchema.shape.profile,
      segments: PlannedActivityPlanSchema.shape.segments,
    }),
    driveParams: driveParamsSchema.nullable(),
    drive: driveSchema.nullable(),
    updatedAt: timestamp,
  })
  .refine(({ plan, speed }) => PlannedActivityPlanSchema.safeParse({ ...plan, speed }).success);

const reading = z.number().nullable();
const series = z.array(reading);
const coordinates = z.array(z.tuple([WaypointSchema.shape.lon, WaypointSchema.shape.lat])).min(2);
export const completedSchema = z
  .object({
    id: z.uuidv4(),
    garminActivityId: z.int().nullable(),
    fileSha256: z.string().nullable(),
    activityType: z.string(),
    activityName: z.string(),
    averageSpeed: reading,
    maxSpeed: reading,
    avgHeartRate: z.int().nullable(),
    maxHeartRate: z.int().nullable(),
    deviceManufacturer: z.string().nullable(),
    deviceName: z.string().nullable(),
    avgElevation: reading,
    elevationGain: reading,
    beginTimestamp: z.int().nullable(),
    calories: reading,
    distance: reading,
    duration: reading,
    locationName: z.string(),
    movingDuration: reading,
    importSource: z.string(),
    importedAt: timestamp,
    hideActivity: z.boolean(),
    route: z.object({ type: z.literal('MultiLineString'), coordinates: z.array(coordinates) }).nullable(),
    measurements: z.array(z.object({ timestamps: series, speeds: series, heartRates: series, elevations: series })).nullable(),
  })
  .refine(({ route, measurements }) => {
    if (!route || !measurements) return route === null && measurements === null;
    return (
      route.coordinates.length === measurements.length &&
      route.coordinates.every((leg, index) => Object.values(measurements[index]).every((values) => values.length === leg.length))
    );
  });
