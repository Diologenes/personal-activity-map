import { sum } from 'd3-array';
import type { ActivitySummary } from '../../shared/types/activity-list-item';

export function activityTotal(activities: readonly ActivitySummary[], field: 'distance' | 'duration'): number | null {
  // A missing measurement is displayed as a dash, while a recorded zero is valid.
  if (!activities.some((activity) => activity[field] !== null)) return null;
  return sum(activities, (activity) => activity[field]);
}
