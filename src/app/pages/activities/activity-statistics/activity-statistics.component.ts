import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmCarousel, HlmCarouselContent, HlmCarouselItem, HlmCarouselNext, HlmCarouselPrevious } from '@spartan-ng/helm/carousel';
import { AppStore } from '../../../app.store';
import { buildActivityStatistics } from './activity-statistics.utils';
import { StatisticTypeActivityCountComponent } from './statistic-type-activity-count/statistic-type-activity-count.component';
import { StatisticTypeAverageDistanceComponent } from './statistic-type-average-distance/statistic-type-average-distance.component';
import { StatisticTypeAverageDurationComponent } from './statistic-type-average-duration/statistic-type-average-duration.component';
import { StatisticTypeLongestDistanceComponent } from './statistic-type-longest-distance/statistic-type-longest-distance.component';
import { StatisticTypeLongestDurationComponent } from './statistic-type-longest-duration/statistic-type-longest-duration.component';
import { StatisticTypeMonthlyDistanceChartComponent } from './statistic-type-monthly-distance-chart/statistic-type-monthly-distance-chart.component';
import { StatisticTypeTotalDistanceComponent } from './statistic-type-total-distance/statistic-type-total-distance.component';
import { StatisticTypeTotalDurationComponent } from './statistic-type-total-duration/statistic-type-total-duration.component';

@Component({
  selector: 'app-activity-statistics',
  imports: [
    TranslocoPipe,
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
  readonly #appStore = inject(AppStore);

  // Disable slide animations when the system's reduced motion setting is enabled.
  protected readonly carouselOptions = { breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } };

  protected readonly statistics = computed(() => buildActivityStatistics(this.#appStore.visibleActivities()));
}
