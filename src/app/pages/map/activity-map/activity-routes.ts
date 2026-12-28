import type { Feature, MultiLineString } from 'geojson';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';

export function activityRoutes(activities: readonly ActivityListItem[]) {
  const features: (Feature<MultiLineString> & { id: number })[] = [];
  for (const { id, simplifiedRoute } of activities) {
    if (!simplifiedRoute?.coordinates.length) continue;
    features.push({ type: 'Feature', id, properties: {}, geometry: simplifiedRoute });
  }
  return { type: 'FeatureCollection' as const, features };
}
