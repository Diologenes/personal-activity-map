import type { DrivePreferences, RoutingProvider } from '../schemas/app-settings.schema';
import type { z } from 'zod';
import type { PlannedActivityPlanSchema, ProfileSchema, SegmentSchema, WaypointSchema } from '../schemas/planning.schema';

export type Waypoint = z.infer<typeof WaypointSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type Segment = z.infer<typeof SegmentSchema>;
export type PlannedActivityPlan = z.infer<typeof PlannedActivityPlanSchema>;
export type RoutingError = 'limited' | 'failed';
export type RouteResult = Segment[] | RoutingError;
export type DriveParams = { home: Waypoint; start: Waypoint; provider: RoutingProvider; preferences: DrivePreferences };
export type Drive = { truncated: boolean; coordinates: [number, number][]; kilometers: number; seconds: number };
export type DriveResult = Drive | 'unreachable' | RoutingError;
export type PlannedActivityRoute = { id: number; coordinates: [number, number][][] };
export type PlannedActivity = { id: number; name: string; plan: PlannedActivityPlan };
export const plannedActivitiesPerPage = 60;

export type PlannedActivitySummary = {
  id: number;
  name: string;
  updatedAt: Date;
  creator: string;
  locationName: string | null;
  meters: number;
  speed: number;
  elevationGain: number | null;
};
