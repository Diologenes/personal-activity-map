import { LngLat } from 'maplibre-gl';
import { planElevationGain } from '../../../../shared/plan-metrics';
import { interpolateCoordinate, vertexDistances } from '../../../../shared/segment-geometry';
import type { Segment } from '../../../../shared/types/planning';
import { createProfile, type ChartPoint } from '../../../components/elevation-profile/elevation-profile';

export type PlanElevationPoint = ChartPoint & { position: LngLat };

// Walk the ordered samples along the geometry, scaling to Valhalla's leg distance.
function samplePositions(leg: Segment) {
  const { coordinates } = leg.geometry;
  const lengths = vertexDistances(leg);
  let end = 1;
  return (target: number) => {
    while (end < lengths.length - 1 && lengths[end] < target) end++;
    const span = lengths[end] - lengths[end - 1];
    const fraction = span ? (target - lengths[end - 1]) / span : 0;
    return new LngLat(...interpolateCoordinate(coordinates[end - 1], coordinates[end], fraction));
  };
}

export function planElevation(legs: readonly Segment[]) {
  const segments: PlanElevationPoint[][] = [];
  let offset = 0;
  for (const leg of legs) {
    const positionAt = samplePositions(leg);
    let line: PlanElevationPoint[] = [];
    for (const { distance, elevation } of leg.samples) {
      if (elevation == null) {
        line = [];
        continue;
      }
      line.push({ distance: offset + distance, elevation, position: positionAt(distance) });
      if (line.length === 2) segments.push(line);
    }
    offset += leg.distance;
  }
  return { chart: createProfile(segments, offset), gain: planElevationGain(legs) };
}
