import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../../shared/types/activity-list-item';
import { StatisticCardComponent } from '../statistic-card/statistic-card.component';

const numberFormatter = new Intl.NumberFormat();

@Component({
  selector: 'app-statistic-type-activity-count',
  imports: [TranslocoPipe, StatisticCardComponent],
  host: { class: 'block min-w-0' },
  template: `<app-statistic-card [label]="'common.activities' | transloco" [value]="formattedCount()" />`,
})
export class StatisticTypeActivityCountComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly formattedCount = computed(() => numberFormatter.format(this.activities().length));
}
