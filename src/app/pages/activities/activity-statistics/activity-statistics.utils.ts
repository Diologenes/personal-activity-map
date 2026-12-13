import { groups, max, rollup, sum } from 'd3-array';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import type { StatisticActivityYear } from './statistic-activity-year';

export function buildActivityStatistics(activities: readonly ActivitySummary[]) {
  const datedActivities = activities.flatMap((activity) => {
    if (activity.beginTimestamp === null) return [];
    const date = new Date(activity.beginTimestamp);
    if (Number.isNaN(date.getTime())) return [];
    return [{ activity, year: date.getFullYear(), month: date.getMonth() }];
  });

  const years: StatisticActivityYear[] = [];
  let chartMax = 0;
  for (const [year, entries] of groups(datedActivities, (entry) => entry.year)) {
    const monthlyTotals = rollup(
      entries.filter(({ activity }) => activity.distance !== null),
      (month) => ({ activityCount: month.length, activityDistance: sum(month, ({ activity }) => activity.distance) }),
      (entry) => entry.month,
    );

    years.push({ year, activities: entries.map((entry) => entry.activity), monthlyTotals });
    chartMax = Math.max(chartMax, max(monthlyTotals.values(), (month) => month.activityDistance) ?? 0);
  }

  years.sort((a, b) => b.year - a.year);
  return { years, chartMax };
}
