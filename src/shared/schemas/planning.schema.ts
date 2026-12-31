import { z } from 'zod';

export const WaypointSchema = z.object({
  lon: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
});

export const ProfileSchema = z.enum(['asphalt', 'cycleway', 'bicycle', 'pedestrian']);

const CoordinateSchema = z.tuple([WaypointSchema.shape.lon, WaypointSchema.shape.lat]);
const SampleSchema = z.object({ distance: z.number().nonnegative(), elevation: z.number().nullable() });

export const SegmentSchema = z
  .object({
    profile: ProfileSchema,
    ferryRanges: z.array(z.tuple([z.int().nonnegative(), z.int().nonnegative()])).optional(),
    distance: z.number().nonnegative(),
    geometry: z.object({ type: z.literal('LineString'), coordinates: z.array(CoordinateSchema).min(2) }),
    samples: z.array(SampleSchema),
  })
  .refine(
    ({ samples, distance }) => samples.every((sample, i) => sample.distance <= distance && (!i || sample.distance >= samples[i - 1].distance)),
    'Invalid elevation distances',
  );

// Half-kilometer steps for walking, whole kilometers above 10 km/h.
export const planSpeeds = [...Array.from({ length: 19 }, (_, i) => 1 + i * 0.5), ...Array.from({ length: 40 }, (_, i) => 11 + i)];

export const PlannedActivityPlanSchema = z
  .object({
    points: z.array(WaypointSchema).min(2),
    locationName: z.string().trim().optional(),
    profile: ProfileSchema,
    speed: z.number().refine((speed) => planSpeeds.includes(speed)),
    segments: z.array(SegmentSchema),
  })
  .refine(
    ({ points, segments }) => segments.length === points.length - 1 || segments.length === points.length,
    'Expected one segment per waypoint pair and an optional return leg',
  );
