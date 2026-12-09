import type { ActivitySummary } from '../../../../shared/types/activity-list-item';

export function summarizeMeasurements(activities: readonly ActivitySummary[], field: 'distance' | 'duration') {
  let total: number | null = null;
  let count = 0;

  for (const activity of activities) {
    const value = activity[field];
    if (value === null) continue;

    total = (total ?? 0) + value;
    count++;
  }

  return { total, count };
}
