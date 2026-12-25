import { translate, TranslocoService } from '@jsverse/transloco';
import { Component, inject, computed, input } from '@angular/core';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { StatisticMonthlyTotals } from '../statistic-activity-year';

@Component({
  selector: 'app-statistic-type-monthly-distance-chart',
  imports: [HlmTooltip],
  host: { class: 'block min-w-0' },
  templateUrl: './statistic-type-monthly-distance-chart.component.html',
})
export class StatisticTypeMonthlyDistanceChartComponent {
  readonly monthlyTotals = input.required<StatisticMonthlyTotals>();
  readonly chartMax = input.required<number>();

  readonly #transloco = inject(TranslocoService);
  readonly #distancePipe = new ActivityDistancePipe();

  protected readonly months = computed(() => {
    const monthFormatter = new Intl.DateTimeFormat(this.#transloco.getActiveLang(), { month: 'short' });
    const monthlyTotals = this.monthlyTotals();
    const chartMax = this.chartMax();
    const months: { label: string; description: string; height: number }[] = [];

    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
      const label = monthFormatter.format(new Date(2000, monthIndex, 1));
      const monthData = monthlyTotals.get(monthIndex);

      if (monthData === undefined) {
        months.push({ label, description: translate('activities.noDistance', { label }), height: 0 });
        continue;
      }

      const formattedDistance = this.#distancePipe.transform(monthData.activityDistance);
      const height = chartMax === 0 ? 0 : (monthData.activityDistance / chartMax) * 100;
      months.push({ label, description: translate('activities.monthlyDistance', { label, distance: formattedDistance, count: monthData.activityCount }), height });
    }

    return months;
  });
}
