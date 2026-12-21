import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { activityTotal } from '../../../utils/activity-total';

@Component({
  selector: 'app-activity-summary',
  imports: [ActivityDistancePipe, ActivityDurationPipe, ActivityStartPipe],
  host: { class: 'grid min-w-0 grid-cols-1 content-center' },
  templateUrl: './activity-summary.component.html',
})
export class ActivitySummaryComponent {
  readonly compact = input(false);
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly activityTotals = computed(() => ({
    distance: activityTotal(this.activities(), 'distance'),
    duration: activityTotal(this.activities(), 'duration'),
  }));
}
