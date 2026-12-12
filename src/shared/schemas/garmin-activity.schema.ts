import { z } from 'zod';
import type { ActivityRoute } from '../types/activity-route';

export const GarminActivitySchema = z.looseObject({
  activityId: z.number(),
  activityType: z.object({
    typeId: z.number(),
    typeKey: z.string(),
  }),
  activityName: z.string(),
  averageSpeed: z.number().nullish(),
  avgElevation: z.number().nullish(),
  beginTimestamp: z.number().nullish(),
  calories: z.number().nullish(),
  distance: z.number().nullish(),
  duration: z.number().nullish(),
  locationName: z
    .string()
    .nullish()
    .transform((value) => value ?? ''),
  movingDuration: z.number().nullish(),
});

export type GarminActivity = z.infer<typeof GarminActivitySchema>;

export type GarminActivityWithRoute = GarminActivity & { routeGeoJson: ActivityRoute | null };
