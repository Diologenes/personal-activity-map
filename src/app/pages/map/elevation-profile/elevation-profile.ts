import { latLng, type LatLng } from 'leaflet';
import type { ActivityRoute } from '../../../../shared/types/activity-route';

export type ElevationPoint = { distance: number; elevation: number; elapsedTime: number | null; position: LatLng };

export function buildElevationProfile(route: ActivityRoute) {
  const segments: ElevationPoint[][] = [];
  let distance = 0;
  let startTime: number | undefined;

  for (const { geometry, properties } of route.features) {
    let previous: LatLng | undefined;
    let points: ElevationPoint[] = [];

    for (const [index, [longitude, latitude, elevation]] of geometry.coordinates.entries()) {
      const position = latLng(latitude, longitude);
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

      points.push({ distance, elevation, position, elapsedTime });
      if (points.length === 2) segments.push(points);
    }
  }

  if (segments.length === 0 || distance === 0) return null;

  let min = Infinity;
  let max = -Infinity;
  for (const segment of segments) {
    for (const { elevation } of segment) {
      min = Math.min(min, elevation);
      max = Math.max(max, elevation);
    }
  }

  // Keep the chart scale readable even on short or nearly flat routes.
  const bottom = Math.floor((min - 5) / 10) * 10;
  const top = Math.ceil((max + 5) / 10) * 10;
  return { segments, distance, bottom, top, min, max };
}

export function findElevationPoint(segments: readonly (readonly ElevationPoint[])[], distance: number): ElevationPoint | null {
  const segment = segments.find((points) => distance >= points[0].distance && distance <= points[points.length - 1].distance);
  if (!segment) return null;

  let low = 0;
  let high = segment.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (segment[middle].distance < distance) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  const next = segment[low];
  const previous = segment[low - 1];
  return previous && distance - previous.distance <= next.distance - distance ? previous : next;
}
