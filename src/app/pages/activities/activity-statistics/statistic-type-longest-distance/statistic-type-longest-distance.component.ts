import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import { max } from 'd3-array';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-longest-distance',
  imports: [TranslocoPipe, ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'activities.longestDistance' | transloco" [value]="longestDistance() | activityDistance" />`,
})
export class StatisticTypeLongestDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly longestDistance = computed(() => max(this.activities(), (activity) => activity.distance) ?? null);
}
