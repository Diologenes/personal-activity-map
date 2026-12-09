import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDurationPipe } from '../../../../pipes/activity-duration.pipe';
import { summarizeMeasurements } from '../activity-statistics.utils';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-total-duration',
  imports: [ActivityDurationPipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Duration" [value]="totalDuration() | activityDuration" />',
})
export class StatisticTypeTotalDurationComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly totalDuration = computed(() => summarizeMeasurements(this.activities(), 'duration').total);
}
