import type { ActivitySummary } from '../../../../shared/types/activity-list-item';

export type StatisticMonthlyTotals = Map<number, { activityCount: number; activityDistance: number }>;

export type StatisticActivityYear = {
  readonly year: number;
  readonly activities: ActivitySummary[];
  readonly monthlyTotals: StatisticMonthlyTotals;
};
