import type { ActivityRoute } from './activity-route';

export type ActivitySummary = {
  importSource: string;
  id: number;
  activityType: string;
  activityName: string;
  beginTimestamp: number | null;
  distance: number | null;
  duration: number | null;
  locationName: string;
  hideActivity: boolean;
};

export type ActivityListItem = ActivitySummary & {
  routeGeoJson: ActivityRoute | null;
};

export type ActivityWithRouteJson = ActivitySummary & {
  routeGeoJson: string | null;
};
