import type { FeatureCollection, LineString, MultiLineString } from 'geojson';

// One entry per coordinate, with null for missing measurements.
export type RouteMeasurements = {
  timestamps: (number | null)[]; // ms since the Unix epoch
  speeds: (number | null)[]; // m/s
  heartRates: (number | null)[]; // bpm
};

export type CompletedActivityRoute = FeatureCollection<LineString, RouteMeasurements>;

export type UniqueSections = {
  geometry: MultiLineString;
  percentage: number | null;
};
