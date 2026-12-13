import type { MultiLineString, Position } from 'geojson';
import { brotliCompressSync, constants } from 'node:zlib';
import simplify from 'simplify-js';
import type { ActivityRoute } from '../../shared/types/activity-route';

const toleranceMeters = 10;
// Earth's equator is about 40,075 km long. Dividing by 360 gives ~111,320 m per degree.
// For local GPS tracks this is also a useful approximation for a degree of latitude.
const metersPerDegree = 111_320;

function longitudeDelta(from: number, to: number): number {
  // Crossing the date line from 179° to -179° is a 2° step east.
  const delta = to - from;
  if (delta > 180) return delta - 360;
  if (delta < -180) return delta + 360;
  return delta;
}

function simplifySegment(coordinates: Position[]): Position[] {
  if (coordinates.length === 0) return [];

  // simplify-js measures distances in the units of x and y. Use the start as our origin in meters.
  const [startLng, startLat] = coordinates[0];

  // Meridians converge toward the poles. At 60° latitude a degree of longitude is half as wide
  // as at the equator. Use one scale for the entire segment so all points share the same grid.
  const metersPerDegreeLongitude = metersPerDegree * Math.cos((startLat * Math.PI) / 180);
  const points = coordinates.map(([lng, lat]) => ({
    x: longitudeDelta(startLng, lng) * metersPerDegreeLongitude,
    y: (lat - startLat) * metersPerDegree,
    coordinates: [lng, lat],
  }));

  // true skips the radial prefilter and runs Douglas-Peucker directly.
  // simplify-js returns the retained point objects, so we can reuse the original GPS coordinates.
  const simplified = simplify(points, toleranceMeters, true) as typeof points;
  return simplified.map((point) => point.coordinates);
}

function compress(route: ActivityRoute | MultiLineString): Buffer {
  return brotliCompressSync(JSON.stringify(route), { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } });
}

export function encodeRoutes(route: ActivityRoute | null) {
  if (!route?.features.length) return { routeGeoJson: null, routeGeoJsonSimplified: null };

  const simplified: MultiLineString = {
    type: 'MultiLineString',
    coordinates: route.features.map(({ geometry }) => simplifySegment(geometry.coordinates)),
  };
  return { routeGeoJson: compress(route), routeGeoJsonSimplified: compress(simplified) };
}
