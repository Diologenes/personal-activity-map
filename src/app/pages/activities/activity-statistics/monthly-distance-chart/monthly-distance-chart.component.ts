import { translate, TranslocoService } from '@jsverse/transloco';
import { Component, inject, computed, input } from '@angular/core';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import type { MonthlyTotals } from '../activity-statistics.utils';

@Component({
  selector: 'app-monthly-distance-chart',
  imports: [HlmTooltip],
  host: { class: 'block min-w-0' },
  templateUrl: './monthly-distance-chart.component.html',
})
export class MonthlyDistanceChartComponent {
  readonly monthlyTotals = input.required<MonthlyTotals>();
  readonly chartMax = input.required<number>();

  readonly #transloco = inject(TranslocoService);
  readonly #distancePipe = new ActivityDistancePipe();

  protected readonly months = computed(() => {
    const monthFormatter = new Intl.DateTimeFormat(this.#transloco.getActiveLang(), { month: 'short' });
    const monthlyTotals = this.monthlyTotals();
    const chartMax = this.chartMax();
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const label = monthFormatter.format(new Date(2000, monthIndex, 1));
      const month = monthlyTotals.get(monthIndex);
      if (!month) return { label, description: translate('activities.noDistance', { label }), height: 0 };

      const distance = this.#distancePipe.transform(month.activityDistance);
      const height = chartMax === 0 ? 0 : (month.activityDistance / chartMax) * 100;
      return { label, description: translate('activities.monthlyDistance', { label, distance, count: month.activityCount }), height };
    });
  });
}
