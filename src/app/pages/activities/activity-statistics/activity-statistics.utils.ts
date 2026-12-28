import { groups, max, mean, rollup, sum } from 'd3-array';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import { activityTotal } from '../../../utils/activity-total';

export type MonthlyTotals = Map<number, { activityCount: number; activityDistance: number }>;

const numberFormatter = new Intl.NumberFormat();

function yearlyMetrics(activities: ActivitySummary[]) {
  const distance = activityTotal(activities, 'distance');
  return {
    roundedDistance: distance === null ? null : Math.round(distance / 10) * 10,
    totalDuration: activityTotal(activities, 'duration'),
    activityCount: numberFormatter.format(activities.length),
    averageDistance: mean(activities, (activity) => activity.distance) ?? null,
    averageDuration: mean(activities, (activity) => activity.duration) ?? null,
    longestDistance: max(activities, (activity) => activity.distance) ?? null,
    longestDuration: max(activities, (activity) => activity.duration) ?? null,
  };
}

export function buildActivityStatistics(activities: readonly ActivitySummary[]) {
  const datedActivities = activities.flatMap((activity) => {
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
