import type { FeatureCollection, LineString } from 'geojson';

export type ActivityRoute = FeatureCollection<LineString, { timestamps: (number | null)[] }>;
