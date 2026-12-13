import type { MultiLineString, Position } from 'geojson';
import { brotliCompressSync, constants } from 'node:zlib';
import type { ActivityRoute } from '../../shared/types/activity-route';

const toleranceMeters = 10;
const metersPerDegreeLatitude = 111320;

function longitudeDelta(from: number, to: number): number {
  const delta = to - from;
  if (delta > 180) return delta - 360;
  if (delta < -180) return delta + 360;
  return delta;
}

// Work in local meters so the tolerance also applies to east-west tracks at higher latitudes.
function findSplitPoint(points: Position[], first: number, last: number): number | undefined {
  const [startLng, startLat] = points[first];
  const [endLng, endLat] = points[last];
  const midLatitude = (startLat + endLat) / 2;
  const metersPerDegreeLongitude = metersPerDegreeLatitude * Math.cos((midLatitude * Math.PI) / 180);
  const dx = longitudeDelta(startLng, endLng) * metersPerDegreeLongitude;
  const dy = (endLat - startLat) * metersPerDegreeLatitude;
  const lengthSquared = dx * dx + dy * dy;

  let maxDistanceSquared = toleranceMeters ** 2;
  let split: number | undefined;
  for (let i = first + 1; i < last; i++) {
    const [lng, lat] = points[i];
    const x = longitudeDelta(startLng, lng) * metersPerDegreeLongitude;
    const y = (lat - startLat) * metersPerDegreeLatitude;

    // Clamp the nearest point to the segment. A closed loop can have identical endpoints.
    const fraction = lengthSquared === 0 ? 0 : (x * dx + y * dy) / lengthSquared;
    const nearest = Math.max(0, Math.min(1, fraction));
    const distanceSquared = (x - nearest * dx) ** 2 + (y - nearest * dy) ** 2;
    if (distanceSquared > maxDistanceSquared) {
      maxDistanceSquared = distanceSquared;
      split = i;
    }
  }
  return split;
}

function simplifySegment(points: Position[]): Position[] {
  if (points.length === 0) return [];

  // Iterative Douglas-Peucker avoids deep recursion on long tracks.
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const pending: [number, number][] = [[0, points.length - 1]];
  while (pending.length > 0) {
    const [first, last] = pending.pop()!;
    const split = findSplitPoint(points, first, last);
    if (split === undefined) continue;

    keep[split] = 1;
    pending.push([first, split], [split, last]);
  }

  return points.filter((_, index) => keep[index]).map(([lng, lat]) => [lng, lat]);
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
