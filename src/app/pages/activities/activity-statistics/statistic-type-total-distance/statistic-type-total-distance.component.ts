import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { summarizeMeasurements } from '../activity-statistics.utils';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-total-distance',
  imports: [ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Distance" [value]="roundedDistance() | activityDistance" />',
})
export class StatisticTypeTotalDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly roundedDistance = computed(() => {
    const { total: distance } = summarizeMeasurements(this.activities(), 'distance');
    return distance === null ? null : Math.round(distance / 10) * 10;
  });
}
