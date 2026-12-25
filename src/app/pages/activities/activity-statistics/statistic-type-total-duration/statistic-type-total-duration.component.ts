import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDurationPipe } from '../../../../pipes/activity-duration.pipe';
import { activityTotal } from '../../../../utils/activity-total';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-total-duration',
  imports: [TranslocoPipe, ActivityDurationPipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'common.duration' | transloco" [value]="totalDuration() | activityDuration" />`,
})
export class StatisticTypeTotalDurationComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly totalDuration = computed(() => activityTotal(this.activities(), 'duration'));
}
