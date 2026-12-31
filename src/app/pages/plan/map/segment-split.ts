import { interpolateCoordinate, interpolateElevation, vertexDistances, type Coordinate } from '../../../../shared/segment-geometry';
import type { Segment } from '../../../../shared/types/planning';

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
    const boundary = { distance: offset, elevation: interpolateElevation(start, end, offset) };
    beforeCut.push(boundary);
    afterCut.unshift(boundary);
  }
  // The cut may insert a new vertex. Keep ferry indices local to each half.
  const leftEnd = left.length - 1;
  const rightStart = coordinates.length - right.length;
  const first: Segment = {
    ...segment,
    ferryRanges: segment.ferryRanges?.filter(([from]) => from < leftEnd).map(([from, to]) => [from, Math.min(to, leftEnd)]),
    geometry: { type: 'LineString', coordinates: left },
    distance: offset,
    samples: beforeCut,
  };
  const second: Segment = {
    ...segment,
    ferryRanges: segment.ferryRanges?.filter(([, to]) => to > rightStart).map(([from, to]) => [Math.max(0, from - rightStart), to - rightStart]),
    geometry: { type: 'LineString', coordinates: right },
    distance: segment.distance - offset,
    samples: afterCut.map((p) => ({ ...p, distance: p.distance - offset })),
  };
  return { point: { lon: cut[0], lat: cut[1] }, first, second };
}
