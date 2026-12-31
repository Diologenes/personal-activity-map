import { sum } from 'd3-array';
import type { CompletedActivitySummary } from '../../shared/types/completed-activity-list-item';

export function activityTotal(completedActivities: readonly CompletedActivitySummary[], field: 'distance' | 'duration'): number | null {
  // A missing measurement is displayed as a dash, while a recorded zero is valid.
  if (!completedActivities.some((activity) => activity[field] !== null)) return null;
  return sum(completedActivities, (activity) => activity[field]);
}
