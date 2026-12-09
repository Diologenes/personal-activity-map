import { Component, computed, inject } from '@angular/core';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmCarousel, HlmCarouselContent, HlmCarouselItem, HlmCarouselNext, HlmCarouselPrevious } from '@spartan-ng/helm/carousel';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { AppStore } from '../../../app.store';
import { StatisticTypeActivityCountComponent } from './statistic-type-activity-count/statistic-type-activity-count.component';
import type { StatisticActivityYear } from './statistic-activity-year';
import { StatisticTypeAverageDistanceComponent } from './statistic-type-average-distance/statistic-type-average-distance.component';
import { StatisticTypeAverageDurationComponent } from './statistic-type-average-duration/statistic-type-average-duration.component';
import { StatisticTypeLongestDistanceComponent } from './statistic-type-longest-distance/statistic-type-longest-distance.component';
import { StatisticTypeMonthlyDistanceChartComponent } from './statistic-type-monthly-distance-chart/statistic-type-monthly-distance-chart.component';
import { StatisticTypeTotalDistanceComponent } from './statistic-type-total-distance/statistic-type-total-distance.component';
import { StatisticTypeTotalDurationComponent } from './statistic-type-total-duration/statistic-type-total-duration.component';
import { StatisticTypeLongestDurationComponent } from './statistic-type-longest-duration/statistic-type-longest-duration.component';

@Component({
  selector: 'app-activity-statistics',
  imports: [
    HlmCard,
    HlmCardContent,
    HlmCarousel,
    HlmCarouselContent,
    HlmCarouselItem,
    HlmCarouselNext,
    HlmCarouselPrevious,
    StatisticTypeTotalDistanceComponent,
    StatisticTypeTotalDurationComponent,
    StatisticTypeActivityCountComponent,
    StatisticTypeAverageDistanceComponent,
    StatisticTypeAverageDurationComponent,
    StatisticTypeLongestDistanceComponent,
    StatisticTypeMonthlyDistanceChartComponent,
    StatisticTypeLongestDurationComponent,
  ],
  templateUrl: './activity-statistics.component.html',
})
export class ActivityStatisticsComponent {
  private readonly _appStore = inject(AppStore);

  // Disable slide animations when the system's reduced motion setting is enabled.
  protected readonly carouselOptions = { breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } };

  protected readonly statistics = computed(() => {
    const datedActivities: { activity: ActivityListItem; year: number; month: number }[] = [];
    const yearNumbers: number[] = [];

    for (const activity of this._appStore.visibleActivities()) {
      const { beginTimestamp } = activity;
      if (beginTimestamp === null) continue;

      const startDate = new Date(beginTimestamp);
      const year = startDate.getFullYear();

      datedActivities.push({ activity, year, month: startDate.getMonth() });
      if (!yearNumbers.includes(year)) {
        yearNumbers.push(year);
      }
    }

    yearNumbers.sort((a, b) => b - a);
    const years: StatisticActivityYear[] = [];
    let chartMax = 0;

    for (const year of yearNumbers) {
      const activitiesForYear = datedActivities.filter((entry) => entry.year === year);
      const activities = activitiesForYear.map((entry) => entry.activity);

      const monthlyTotals = new Map<number, { activityCount: number; activityDistance: number }>();
      for (const { activity, month } of activitiesForYear) {
        if (activity.distance === null) continue;

        const previousTotalDistance = monthlyTotals.get(month)?.activityDistance ?? 0;
        const previousTotalCount = monthlyTotals.get(month)?.activityCount ?? 0;
        monthlyTotals.set(month, { activityCount: previousTotalCount + 1, activityDistance: previousTotalDistance + activity.distance });
      }

      years.push({ year, activities, monthlyTotals });

      for (const monthlyTotal of monthlyTotals.values()) {
        chartMax = Math.max(chartMax, monthlyTotal.activityDistance);
      }
    }

    return { years, chartMax };
  });
}
