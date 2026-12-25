import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import { mean } from 'd3-array';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

@Component({
  selector: 'app-statistic-type-average-distance',
  imports: [TranslocoPipe, ActivityDistancePipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'activities.avgDistance' | transloco" [value]="averageDistance() | activityDistance" />`,
})
export class StatisticTypeAverageDistanceComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly averageDistance = computed(() => mean(this.activities(), (activity) => activity.distance) ?? null);
}
