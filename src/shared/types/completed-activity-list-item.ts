import type { MultiLineString } from 'geojson';

export type CompletedActivitySummary = {
  importSource: string;
  id: string;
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

export type CompletedActivityListItem = CompletedActivitySummary & {
  simplifiedRoute: MultiLineString | null;
};

export type CompletedActivityWithRouteJson = CompletedActivitySummary & {
  simplifiedRoute: string | null;
};
