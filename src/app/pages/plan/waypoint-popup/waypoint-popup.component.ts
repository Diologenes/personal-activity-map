import { Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrash } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard } from '@spartan-ng/helm/card';
import type { Segment } from '../../../../shared/types/planning';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { PlanDurationPipe } from '../../../pipes/plan-duration.pipe';
import { WaypointBadgeComponent, waypointTitle } from '../waypoint-badge/waypoint-badge.component';

@Component({
  selector: 'app-waypoint-popup',
  imports: [WaypointBadgeComponent, HlmButton, HlmCard, NgIcon, TranslocoPipe, ActivityDistancePipe, PlanDurationPipe],
  providers: [provideIcons({ lucideTrash })],
  host: { class: 'block', tabindex: '-1', '(keydown.escape)': 'dismiss.emit()' },
  templateUrl: './waypoint-popup.component.html',
})
export class WaypointPopupComponent {
  readonly speed = input.required<number>();
  readonly roundTrip = input.required<boolean>();
  readonly index = input.required<number>();
  readonly segments = input.required<readonly Segment[]>();
  readonly remove = output<void>();
  readonly dismiss = output<void>();
  protected readonly title = computed(() => waypointTitle(this.index(), this.segments().length));
  protected readonly legs = computed(() =>
    [this.roundTrip() && this.index() === 0 ? this.segments().length - 1 : this.index() - 1, this.index()].flatMap((index) => {
      const leg = this.segments()[index];
      return leg ? [{ index, distance: leg.distance }] : [];
    }),
  );
}
