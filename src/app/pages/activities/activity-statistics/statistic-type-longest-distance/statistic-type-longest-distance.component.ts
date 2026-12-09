import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-longest-distance',
  imports: [ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Longest distance" [value]="longestDistance() | activityDistance" />',
})
export class StatisticTypeLongestDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly longestDistance = computed(() => {
    let longestDistance: number | null = null;
    for (const { distance } of this.activities()) {
      if (distance === null) continue;
      longestDistance = Math.max(longestDistance ?? distance, distance);
    }

    return longestDistance;
  });
}
