import { distance } from '@turf/distance';
import type { Segment } from './types/planning';

export type Coordinate = [number, number];
type Sample = Segment['samples'][number];

// Elevation samples use Valhalla's leg distance, which can differ from the polyline length.
export function vertexDistances(segment: Segment): number[] {
  const { coordinates } = segment.geometry;
  const lengths = [0];
  for (let i = 1; i < coordinates.length; i++) {
    lengths.push(lengths[i - 1] + distance(coordinates[i - 1], coordinates[i]));
  }
  const total = lengths[lengths.length - 1];
  return total ? lengths.map((length) => (length / total) * segment.distance) : lengths;
}

export function interpolateCoordinate(start: Coordinate, end: Coordinate, fraction: number): Coordinate {
  if (fraction <= 0) return start;
  if (fraction >= 1) return end;
  // Follow the shorter arc across the antimeridian.
  const delta = ((end[0] - start[0] + 540) % 360) - 180;
  const lon = ((start[0] + fraction * delta + 540) % 360) - 180;
  return [lon, start[1] + fraction * (end[1] - start[1])];
}

export function interpolateElevation(left: Sample, right: Sample, distance: number): number | null {
  if (left.elevation == null || right.elevation == null) return null;
  const fraction = (distance - left.distance) / (right.distance - left.distance);
  return left.elevation + fraction * (right.elevation - left.elevation);
}
