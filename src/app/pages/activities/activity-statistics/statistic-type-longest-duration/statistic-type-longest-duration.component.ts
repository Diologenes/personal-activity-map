import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';
import { ActivityDurationPipe } from '../../../../pipes/activity-duration.pipe';

@Component({
  selector: 'app-statistic-type-longest-duration',
  imports: [StatisticCardComponent, ActivityDurationPipe],
  host: { class: 'block min-w-0' },
  template: '<app-statistic-card label="Longest activity" [value]="longestDistance() | activityDuration" />',
})
export class StatisticTypeLongestDurationComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly longestDistance = computed(() => {
    let longestDuration: number | null = null;
    for (const { duration } of this.activities()) {
      if (duration === null) continue;
      longestDuration = Math.max(longestDuration ?? duration, duration);
    }

    return longestDuration;
  });
}
