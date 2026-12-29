import type { z } from 'zod';
import type { AdventurePlanSchema, ProfileSchema, SegmentSchema, WaypointSchema } from '../schemas/planning.schema';

export type Waypoint = z.infer<typeof WaypointSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type Segment = z.infer<typeof SegmentSchema>;
export type AdventurePlan = z.infer<typeof AdventurePlanSchema>;
export type RoutingError = 'limited' | 'failed';
export type RouteResult = Segment[] | RoutingError;
export type Drive = { truncated: boolean; coordinates: [number, number][]; kilometers: number; seconds: number };
export type DriveResult = Drive | 'unreachable' | RoutingError;
export type AdventureRoute = { id: number; coordinates: [number, number][][] };
export type SavedAdventure = { id: number; name: string; plan: AdventurePlan };
export const plannedActivitiesPerPage = 60;

export type AdventureSummary = {
  id: number;
  name: string;
  createdAt: Date;
  locationName: string | null;
  meters: number;
  speed: number;
  elevationGain: number | null;
};
