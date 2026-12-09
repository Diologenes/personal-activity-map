import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDurationPipe } from '../../../../pipes/activity-duration.pipe';
import { summarizeMeasurements } from '../activity-statistics.utils';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-average-duration',
  imports: [ActivityDurationPipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Avg. duration" [value]="averageDuration() | activityDuration" />',
})
export class StatisticTypeAverageDurationComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly averageDuration = computed(() => {
    const { total, count } = summarizeMeasurements(this.activities(), 'duration');
    return total === null ? null : total / count;
  });
}
