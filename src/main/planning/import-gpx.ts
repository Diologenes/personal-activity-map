import { distance } from '@turf/distance';
import { sql } from 'drizzle-orm';
import type { PgliteDatabase } from 'drizzle-orm/pglite';
import type { Coordinate } from '../../shared/segment-geometry';
import type { PlannedActivityPlan, Segment } from '../../shared/types/planning';

const waypointToleranceMeters = 100;
const roundTripGapMeters = 100;

export async function importedPlan(db: PgliteDatabase, track: Segment): Promise<PlannedActivityPlan> {
  const { coordinates } = track.geometry;
  const last = coordinates.length - 1;
  const stops = await intermediateWaypointIndices(db, coordinates);
  const gap = distance(coordinates[0], coordinates[last], { units: 'meters' });

  // Even a small loop needs a second waypoint so the editor can show a return leg.
  if (gap <= roundTripGapMeters && stops.length === 0) {
    const turnaround = findTurnaround(coordinates, gap);
    if (turnaround !== undefined) stops.push(turnaround);
  }

  // Every track keeps its final segment. On a round trip the start doubles as the destination.
  const roundTrip = gap <= roundTripGapMeters && stops.length > 0;
  const boundaries = [0, ...stops, last];
  const waypointIndices = roundTrip ? boundaries.slice(0, -1) : boundaries;
  const points = waypointIndices.map((index) => {
    const [lon, lat] = coordinates[index];
    return { lon, lat };
  });
  const segments = splitOriginalTrack(track, boundaries);
  return { profile: track.profile, speed: 18, points, segments };
}

async function intermediateWaypointIndices(db: PgliteDatabase, coordinates: Coordinate[]) {
  // A track may visit the same place twice. Store each point's position in the GPX
  // as the third coordinate (Z) so we can tell those visits apart after simplification.
  const numberedTrack = JSON.stringify({
    type: 'LineString',
    coordinates: coordinates.map(([lon, lat], index) => [lon, lat, index]),
  });

  // GPS coordinates are in degrees. Use a local map centred on the start to measure in metres.
  const [lon, lat] = coordinates[0];
  const localMap = `+proj=aeqd +lat_0=${lat} +lon_0=${lon} +datum=WGS84 +units=m`;
  const { rows } = await db.execute<{ idx: number }>(sql`
    WITH track_in_meters AS (
      SELECT ST_Transform(ST_GeomFromGeoJSON(${numberedTrack}::text),
        '+proj=longlat +datum=WGS84', ${localMap}::text) AS line
    ), simplified AS (
      SELECT ST_Simplify(line, ${waypointToleranceMeters}, true) AS line FROM track_in_meters
    )
    SELECT ST_Z(geom)::integer AS idx
    FROM simplified, ST_DumpPoints(line)
    ORDER BY path
  `);
  const last = coordinates.length - 1;
  return rows.map((row) => row.idx).filter((index) => index > 0 && index < last);
}

function findTurnaround(coordinates: Coordinate[], gap: number) {
  let farthestDistance = gap;
  let turnaround: number | undefined;
  for (let i = 1; i < coordinates.length - 1; i++) {
    const meters = distance(coordinates[0], coordinates[i], { units: 'meters' });
    if (meters > farthestDistance) {
      farthestDistance = meters;
      turnaround = i;
    }
  }
  // With distinct endpoints, a short walk entirely within the start area may be one-way.
  if (gap > 0 && farthestDistance <= roundTripGapMeters) return undefined;
  return turnaround;
}

function splitOriginalTrack(track: Segment, boundaries: number[]): Segment[] {
  const hasElevation = track.samples.some((sample) => sample.elevation !== null);
  const segments: Segment[] = [];
  for (let i = 1; i < boundaries.length; i++) {
    const from = boundaries[i - 1];
    const to = boundaries[i];
    // Adjacent segments share their endpoint. Keep every GPX point in between.
    const coordinates = track.geometry.coordinates.slice(from, to + 1);
    const startDistance = track.samples[from].distance;
    const endDistance = track.samples[to].distance;

    // The editor measures elevation samples from the start of each segment.
    const samples = hasElevation ? track.samples.slice(from, to + 1) : [];
    segments.push({
      profile: track.profile,
      geometry: { type: 'LineString', coordinates },
      distance: endDistance - startDistance,
      samples: samples.map((sample) => ({ ...sample, distance: sample.distance - startDistance })),
    });
  }
  return segments;
}
