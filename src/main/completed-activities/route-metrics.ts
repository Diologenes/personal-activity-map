import { distance as turfDistance } from '@turf/distance';
import type { CompletedActivityRoute } from '../../shared/types/completed-activity-route';

// Derive summaries and fill missing point speeds without bridging recording gaps.
export function deriveRouteMetrics(features: CompletedActivityRoute['features']) {
  let distance = 0;
  let beginTimestamp: number | null = null;
  let maxSpeed: number | null = null;
  let elevationGain: number | null = null;
  let elevationSum = 0;
  let elevationCount = 0;

  for (const { geometry, properties } of features) {
    const { timestamps, speeds } = properties;
    for (const [index, position] of geometry.coordinates.entries()) {
      const timestamp = timestamps[index];
      beginTimestamp ??= timestamp;
      const elevation = position[2];
      if (elevation != null) {
        elevationSum += elevation;
        elevationCount++;
      }

      const previous = geometry.coordinates[index - 1];
      if (previous) {
        const meters = turfDistance(previous, position, { units: 'meters' });
        distance += meters;
        if (previous[2] != null && elevation != null) elevationGain = (elevationGain ?? 0) + Math.max(0, elevation - previous[2]);

        const previousTime = timestamps[index - 1];
        if (previousTime != null && timestamp != null && timestamp > previousTime) speeds[index] ??= (meters * 1000) / (timestamp - previousTime);
      }
      if (speeds[index] != null) maxSpeed = Math.max(maxSpeed ?? 0, speeds[index]);
    }
  }

  // A partial track can still be dated, but its full duration is unknown.
  const start = features[0]?.properties.timestamps[0];
  const end = features.at(-1)?.properties.timestamps.at(-1);
  const duration = start != null && end != null && end > start ? (end - start) / 1000 : null;
  return {
    beginTimestamp,
    distance,
    duration,
    averageSpeed: duration === null ? null : distance / duration,
    maxSpeed,
    avgElevation: elevationCount ? elevationSum / elevationCount : null,
    elevationGain,
  };
}
