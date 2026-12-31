import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, inject } from '@angular/core';
import { HlmCard, HlmCardContent } from '@spartan-ng/helm/card';
import { HlmCarousel, HlmCarouselContent, HlmCarouselItem, HlmCarouselNext, HlmCarouselPrevious } from '@spartan-ng/helm/carousel';
import { AppStore } from '../../../app.store';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { buildActivityStatistics } from './activity-statistics.utils';
import { StatisticCardComponent } from './statistic-card/statistic-card.component';
import { MonthlyDistanceChartComponent } from './monthly-distance-chart/monthly-distance-chart.component';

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
    ActivityDistancePipe,
    ActivityDurationPipe,
    StatisticCardComponent,
    MonthlyDistanceChartComponent,
  ],
  templateUrl: './activity-statistics.component.html',
})
export class ActivityStatisticsComponent {
  readonly #appStore = inject(AppStore);

  // Disable slide animations when the system's reduced motion setting is enabled.
  protected readonly carouselOptions = { breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } };

  protected readonly statistics = computed(() => buildActivityStatistics(this.#appStore.visibleCompletedActivities()));
}
