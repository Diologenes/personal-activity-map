import type { MultiLineString } from 'geojson';

export type ActivitySummary = {
  importSource: string;
  id: number;
  activityType: string;
  activityName: string;
  beginTimestamp: number | null;
  distance: number | null;
  averageSpeed: number | null;
  avgHeartRate: number | null;
  maxHeartRate: number | null;
  calories: number | null;
  deviceManufacturer: string | null;
  deviceName: string | null;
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
