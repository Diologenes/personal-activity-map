import type { MultiLineString } from 'geojson';

export type ActivitySummary = {
  importSource: string;
  id: number;
  activityType: string;
  activityName: string;
  beginTimestamp: number | null;
  distance: number | null;
  elevationGain: number | null;
  duration: number | null;
  locationName: string;
  hideActivity: boolean;
};

export type ActivityListItem = ActivitySummary & {
  simplifiedRoute: MultiLineString | null;
};

export type ActivityWithRouteJson = ActivitySummary & {
  simplifiedRoute: string | null;
};
