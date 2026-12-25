import { TranslocoPipe } from '@jsverse/transloco';
import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePersonEllipse, lucideRouteArrowRight, lucideRotateCwClock } from '@ng-icons/lucide';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { activityTotal } from '../../../utils/activity-total';

@Component({
  selector: 'app-activities-summary',
  providers: [provideIcons({ lucidePersonEllipse, lucideRouteArrowRight, lucideRotateCwClock })],
  imports: [TranslocoPipe, NgIcon, ActivityDistancePipe, ActivityDurationPipe],
  host: { class: 'grid min-w-0 grid-cols-1 content-center' },
  templateUrl: './activities-summary.component.html',
})
export class ActivitiesSummaryComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly activityTotals = computed(() => ({
    distance: activityTotal(this.activities(), 'distance'),
    duration: activityTotal(this.activities(), 'duration'),
  }));
}
