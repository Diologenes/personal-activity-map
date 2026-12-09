import type { FeatureCollection, LineString } from 'geojson';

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
  routeGeoJson: FeatureCollection<LineString> | null;
};

export type ActivityWithRouteJson = ActivitySummary & {
  routeGeoJsonText: string | null;
};
