import { bisector, extent } from 'd3-array';
import { LngLat } from 'maplibre-gl';
import type { ActivityRoute } from '../../../../shared/types/activity-route';

export type ElevationPoint = { distance: number; elevation: number; elapsedTime: number | null; speed: number | null; heartRate: number | null; position: LngLat };

const byDistance = bisector<ElevationPoint, number>((point) => point.distance);

export function buildElevationProfile(route: ActivityRoute) {
  const segments: ElevationPoint[][] = [];
  let distance = 0;
  let startTime: number | undefined;

  for (const { geometry, properties } of route.features) {
    let previous: LngLat | undefined;
    let points: ElevationPoint[] = [];

    for (const [index, [longitude, latitude, elevation]] of geometry.coordinates.entries()) {
      const position = new LngLat(longitude, latitude);
      if (previous) distance += previous.distanceTo(position);
      previous = position;

      const timestamp = properties.timestamps[index];
      let elapsedTime: number | null = null;
      if (timestamp != null && Number.isFinite(timestamp)) {
        startTime ??= timestamp;
        if (timestamp >= startTime) elapsedTime = (timestamp - startTime) / 1000;
      }

      if (!Number.isFinite(elevation)) {
        points = [];
        continue;
      }

      const speed = properties.speeds[index] ?? null;
      const heartRate = properties.heartRates[index] ?? null;
      points.push({ distance, elevation, position, elapsedTime, speed, heartRate });
      if (points.length === 2) segments.push(points);
    }
  }

  if (distance === 0) return null;
  const [min, max] = extent(segments.length === 1 ? segments[0] : segments.flat(), (point) => point.elevation);
  if (min === undefined) return null;

  // Keep the chart scale readable even on short or nearly flat routes.
  const bottom = Math.floor((min - 5) / 10) * 10;
  const top = Math.ceil((max + 5) / 10) * 10;
  return { segments, distance, bottom, top, min, max };
}

export function findElevationPoint(segments: readonly (readonly ElevationPoint[])[], distance: number): ElevationPoint | null {
  const segment = segments.find((points) => distance >= points[0].distance && distance <= points[points.length - 1].distance);
  if (!segment) return null;

  // Prefer the earlier point on a tie, whereas bisector.center chooses the later one.
  const index = byDistance.left(segment, distance);
  const next = segment[index];
  const previous = segment[index - 1];
  return previous && distance - previous.distance <= next.distance - distance ? previous : next;
}
