import { interpolateCoordinate, vertexDistances } from '../../../../shared/segment-geometry';
import type { Segment } from '../../../../shared/types/planning';

type Coordinate = [number, number];
type Pixel = { x: number; y: number };
export type RouteHit = { index: number; edge: number; fraction: number; gap: number };

export function nearestEdge(click: Pixel, segments: readonly Segment[], project: (coordinate: Coordinate) => Pixel): RouteHit | undefined {
  let best = Infinity;
  let hit: RouteHit | undefined;
  for (const index of segments.keys()) {
    const coordinates = segments[index]?.geometry.coordinates;
    if (!coordinates?.length) continue;
    let a = project(coordinates[0]);
    for (let edge = 0; edge < coordinates.length - 1; edge++) {
      const b = project(coordinates[edge + 1]);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const squared = dx * dx + dy * dy;
      if (squared) {
        const fraction = Math.max(0, Math.min(1, ((click.x - a.x) * dx + (click.y - a.y) * dy) / squared));
        const gap = Math.hypot(click.x - a.x - dx * fraction, click.y - a.y - dy * fraction);
        if (gap < best) {
          best = gap;
          hit = { index, edge, fraction, gap };
        }
      }
      a = b;
    }
  }
  return hit;
}

export function splitSegment(segment: Segment, { edge, fraction }: RouteHit) {
  const { coordinates } = segment.geometry;
  const cut = interpolateCoordinate(coordinates[edge], coordinates[edge + 1], fraction);
  const left = coordinates.slice(0, edge + 1);
  const right = coordinates.slice(edge + 1);
  if (fraction > 0) left.push(cut);
  if (fraction < 1) right.unshift(cut);
  if (left.length < 2 || right.length < 2) return;

  const lengths = vertexDistances(segment);
  const offset = lengths[edge] + fraction * (lengths[edge + 1] - lengths[edge]);
  if (offset <= 0 || offset >= segment.distance) return;
  const samples = segment.samples;
  const beforeCut = samples.filter((p) => p.distance <= offset);
  const afterCut = samples.filter((p) => p.distance >= offset);
  const start = beforeCut.at(-1);
  const end = afterCut[0];
  if (start && end && start.distance < offset && offset < end.distance) {
    const ratio = (offset - start.distance) / (end.distance - start.distance);
    const elevation = start.elevation == null || end.elevation == null ? null : start.elevation + ratio * (end.elevation - start.elevation);
    const boundary = { distance: offset, elevation };
    beforeCut.push(boundary);
    afterCut.unshift(boundary);
  }
  const first: Segment = { ...segment, geometry: { type: 'LineString', coordinates: left }, distance: offset, samples: beforeCut };
  const second: Segment = {
    ...segment,
    geometry: { type: 'LineString', coordinates: right },
    distance: segment.distance - offset,
    samples: afterCut.map((p) => ({ ...p, distance: p.distance - offset })),
  };
  return { point: { lon: cut[0], lat: cut[1] }, first, second };
}
