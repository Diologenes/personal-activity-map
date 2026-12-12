import { Component, computed, input } from '@angular/core';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';

@Component({
  selector: 'app-activity-summary',
  imports: [ActivityDistancePipe, ActivityDurationPipe, ActivityStartPipe],
  host: { class: 'border-border bg-background/95 grid min-w-0 shrink-0 grid-cols-1 content-center rounded-3xl border px-4 py-3 shadow-lg backdrop-blur-md' },
  templateUrl: './activity-summary.component.html',
})
export class ActivitySummaryComponent {
  readonly activities = input.required<readonly ActivitySummary[]>();

  protected readonly activityTotals = computed(() =>
    this.activities().reduce<{ distance: number | null; duration: number | null }>(
      (totals, { distance, duration }) => ({
        distance: distance === null ? totals.distance : (totals.distance ?? 0) + distance,
        duration: duration === null ? totals.duration : (totals.duration ?? 0) + duration,
      }),
      { distance: null, duration: null },
    ),
  );
}
