import { TranslocoPipe } from '@jsverse/transloco';
import { Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRouteArrowRight, lucideRotateCwClock, lucideMountain, lucideCalendar, lucideMapPin } from '@ng-icons/lucide';
import type { ActivitySummary } from '../../../../shared/types/activity-list-item';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';

@Component({
  selector: 'app-activity-summary',
  providers: [provideIcons({ lucideRouteArrowRight, lucideRotateCwClock, lucideMountain, lucideCalendar, lucideMapPin })],
  imports: [TranslocoPipe, NgIcon, ActivityDistancePipe, ActivityDurationPipe, ActivityStartPipe],
  host: { class: 'grid min-w-0 grid-cols-1 content-center' },
  templateUrl: './activity-summary.component.html',
})
export class ActivitySummaryComponent {
  readonly compact = input(false);
  readonly activity = input.required<ActivitySummary>();
}
