import type { FeatureCollection, LineString, MultiLineString } from 'geojson';

export type ActivityRoute = FeatureCollection<
  LineString,
  {
    // One entry per coordinate, with null for missing measurements.
    timestamps: (number | null)[];
    speeds: (number | null)[]; // m/s
    heartRates: (number | null)[]; // bpm
  }
>;

export type UniqueSections = {
  geometry: MultiLineString;
  percentage: number | null;
};
