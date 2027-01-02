import type { Feature, MultiLineString } from 'geojson';
import type { CompletedActivityListItem } from '../../shared/types/completed-activity-list-item';

export function completedActivityRoutes(completedActivities: readonly CompletedActivityListItem[]) {
  const features: Feature<MultiLineString, { activityId: string }>[] = [];
  for (const { id, simplifiedRoute } of completedActivities) {
    if (!simplifiedRoute?.coordinates.length) continue;
    features.push({ type: 'Feature', properties: { activityId: id }, geometry: simplifiedRoute });
  }
  return { type: 'FeatureCollection' as const, features };
}
