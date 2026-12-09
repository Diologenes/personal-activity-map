import { Component, computed, input } from '@angular/core';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { ActivityDistancePipe } from '../../../../pipes/activity-distance.pipe';
import { StatisticMonthlyTotals } from '../statistic-activity-year';

const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-statistic-type-monthly-distance-chart',
  imports: [HlmTooltip],
  host: { class: 'block min-w-0' },
  templateUrl: './statistic-type-monthly-distance-chart.component.html',
})
export class StatisticTypeMonthlyDistanceChartComponent {
  readonly monthlyTotals = input.required<StatisticMonthlyTotals>();
  readonly chartMax = input.required<number>();

  private readonly distancePipe = new ActivityDistancePipe();

  protected readonly months = computed(() => {
    const monthlyTotals = this.monthlyTotals();
    const chartMax = this.chartMax();
    const months: { label: string; description: string; height: number }[] = [];

    for (let monthIndex = 0; monthIndex < monthLabels.length; monthIndex++) {
      const label = monthLabels[monthIndex];
      const monthData = monthlyTotals.get(monthIndex);

      if (monthData === undefined) {
        months.push({ label, description: `${label}: No recorded distance`, height: 0 });
        continue;
      }

      const formattedDistance = this.distancePipe.transform(monthData.activityDistance);
      const height = chartMax === 0 ? 0 : (monthData.activityDistance / chartMax) * 100;
      months.push({ label, description: `${label}: ${formattedDistance} (${monthData.activityCount} activities)`, height });
    }

    return months;
  });
}
