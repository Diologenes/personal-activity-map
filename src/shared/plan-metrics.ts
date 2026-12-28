import type { Segment } from './types/planning';

export function planDistance(segments: readonly Segment[]): number {
  return segments.reduce((sum, segment) => sum + segment.distance, 0);
}

export function planElevationGain(segments: readonly Segment[]): number | null {
  let gain = 0;
  for (const { samples } of segments) {
    if (samples.length < 2) return null;
    let previous: number | undefined;
    for (const { elevation } of samples) {
      if (elevation == null) return null;
      if (previous !== undefined) gain += Math.max(0, elevation - previous);
      previous = elevation;
    }
  }
  return Math.round(gain);
}
