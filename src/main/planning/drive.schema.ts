import { z } from 'zod';
import { DrivePreferencesSchema, RoutingProviderSchema } from '../../shared/schemas/app-settings.schema';
import { WaypointSchema } from '../../shared/schemas/planning.schema';

export const driveParamsSchema = z.object({
  home: WaypointSchema,
  start: WaypointSchema,
  provider: RoutingProviderSchema,
  preferences: DrivePreferencesSchema,
});
export const driveSchema = z.object({
  truncated: z.boolean(),
  coordinates: z.array(z.tuple([WaypointSchema.shape.lon, WaypointSchema.shape.lat])),
  kilometers: z.number(),
  seconds: z.number(),
});
