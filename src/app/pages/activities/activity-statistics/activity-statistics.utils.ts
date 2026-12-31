import { groups, max, mean, rollup, sum } from 'd3-array';
import type { CompletedActivitySummary } from '../../../../shared/types/completed-activity-list-item';
import { activityTotal } from '../../../utils/activity-total';

export type MonthlyTotals = Map<number, { activityCount: number; activityDistance: number }>;

const numberFormatter = new Intl.NumberFormat();

function yearlyMetrics(completedActivities: CompletedActivitySummary[]) {
  const distance = activityTotal(completedActivities, 'distance');
  return {
    roundedDistance: distance === null ? null : Math.round(distance / 10) * 10,
    totalDuration: activityTotal(completedActivities, 'duration'),
    activityCount: numberFormatter.format(completedActivities.length),
    averageDistance: mean(completedActivities, (activity) => activity.distance) ?? null,
    averageDuration: mean(completedActivities, (activity) => activity.duration) ?? null,
    longestDistance: max(completedActivities, (activity) => activity.distance) ?? null,
    longestDuration: max(completedActivities, (activity) => activity.duration) ?? null,
  };
}

export function buildActivityStatistics(completedActivities: readonly CompletedActivitySummary[]) {
  const datedActivities = completedActivities.flatMap((activity) => {
    if (activity.beginTimestamp === null) return [];
    const date = new Date(activity.beginTimestamp);
    if (Number.isNaN(date.getTime())) return [];
    return [{ activity, year: date.getFullYear(), month: date.getMonth() }];
  });

  const years = [];
  let chartMax = 0;
  for (const [year, entries] of groups(datedActivities, (entry) => entry.year)) {
    const monthlyTotals = rollup(
      entries.filter(({ activity }) => activity.distance !== null),
      (month) => ({ activityCount: month.length, activityDistance: sum(month, ({ activity }) => activity.distance) }),
      (entry) => entry.month,
    );

    years.push({ year, monthlyTotals, ...yearlyMetrics(entries.map((entry) => entry.activity)) });
    chartMax = Math.max(chartMax, max(monthlyTotals.values(), (month) => month.activityDistance) ?? 0);
  }

  years.sort((a, b) => b.year - a.year);
  return { years, chartMax };
}
