import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucideGauge, lucideHeartPulse, lucideMountain, lucideRoute } from '@ng-icons/lucide';
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import type { ChartPoint, ElevationPoint } from '../elevation-profile/elevation-profile';

@Component({
  selector: 'app-profile-tooltip',
  imports: [ActivityDistancePipe, NgIcon, TranslocoPipe],
  providers: [provideIcons({ lucideClock, lucideGauge, lucideHeartPulse, lucideMountain, lucideRoute })],
  host: {
    class: 'pointer-events-none z-1 rounded-lg border border-border bg-popover px-2 py-1 font-semibold whitespace-nowrap text-foreground tabular-nums',
    '[class.hidden]': 'point() === null',
  },
  templateUrl: './profile-tooltip.component.html',
  styleUrl: './profile-tooltip.component.css',
})
export class ProfileTooltipComponent {
  readonly point = input.required<ElevationPoint | (ChartPoint & { elapsedTime: number }) | null>();
  protected readonly speedFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  protected readonly round = Math.round;

  protected formatElapsedTime(elapsedTime: number | null): string {
    if (elapsedTime === null) return '—';

    const seconds = Math.floor(elapsedTime);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
  }
}
