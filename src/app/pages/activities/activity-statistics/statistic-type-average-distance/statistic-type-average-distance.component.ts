import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { summarizeMeasurements } from '../activity-statistics.utils';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-average-distance',
  imports: [ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Avg. distance" [value]="averageDistance() | activityDistance" />',
})
export class StatisticTypeAverageDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly averageDistance = computed(() => {
    const { total, count } = summarizeMeasurements(this.activities(), 'distance');
    return total === null ? null : total / count;
  });
}
