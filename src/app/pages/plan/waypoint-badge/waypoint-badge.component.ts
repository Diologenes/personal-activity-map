import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDownToDot, lucideArrowUpFromDot } from '@ng-icons/lucide';

export function waypointTitle(index: number, last: number) {
  if (index === 0) return 'plan.origin';
  return index === last ? 'plan.destination' : 'plan.waypoint';
}

@Component({
  selector: 'app-waypoint-badge',
  imports: [NgIcon, TranslocoPipe],
  providers: [provideIcons({ lucideArrowUpFromDot, lucideArrowDownToDot })],
  host: {
    class: 'pointer-events-none inline-grid shrink-0 place-items-center rounded-full font-bold shadow-sm tabular-nums',
    '[class]': "compact() ? 'size-6 border text-xs' : 'size-8 border-2 text-sm'",
  },
  templateUrl: './waypoint-badge.component.html',
})
export class WaypointBadgeComponent {
  readonly index = input.required<number>();
  readonly last = input.required<number>();
  readonly compact = input(false);
  protected readonly title = computed(() => waypointTitle(this.index(), this.last()));
}
