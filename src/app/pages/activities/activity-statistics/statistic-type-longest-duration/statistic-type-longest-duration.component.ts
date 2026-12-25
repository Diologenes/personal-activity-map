import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import { max } from 'd3-array';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDurationPipe } from '../../../../pipes/activity-duration.pipe';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-longest-duration',
  imports: [TranslocoPipe, StatisticCardComponent, ActivityDurationPipe],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'activities.longestActivity' | transloco" [value]="longestDuration() | activityDuration" />`,
})
export class StatisticTypeLongestDurationComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly longestDuration = computed(() => max(this.activities(), (activity) => activity.duration) ?? null);
}
