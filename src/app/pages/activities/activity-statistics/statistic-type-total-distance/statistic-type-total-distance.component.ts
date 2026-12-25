import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { activityTotal } from '../../../../utils/activity-total';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-total-distance',
  imports: [TranslocoPipe, ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'common.distance' | transloco" [value]="roundedDistance() | activityDistance" />`,
})
export class StatisticTypeTotalDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly roundedDistance = computed(() => {
    const distance = activityTotal(this.activities(), 'distance');
    return distance === null ? null : Math.round(distance / 10) * 10;
  });
}
