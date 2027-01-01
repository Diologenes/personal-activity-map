import { Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toast } from '@spartan-ng/brain/sonner';
import { translate, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBox, lucideDownload, lucideTrash } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardAction, HlmCardContent } from '@spartan-ng/helm/card';
import type { PlannedActivitySummary } from '../../../../shared/types/planning';
import { PropertyValueComponent } from '../../../components/property-value/property-value.component';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { SettingsService } from '../../../services/settings.service';
import { PlanDurationPipe } from '../../../pipes/plan-duration.pipe';

@Component({
  selector: 'app-planned-activity-card',
  providers: [provideIcons({ lucideBox, lucideDownload, lucideTrash })],
  imports: [HlmButton, HlmCardAction, NgIcon, RouterLink, TranslocoPipe, HlmCard, HlmCardContent, PropertyValueComponent, ActivityStartPipe, PlanDurationPipe],
  host: { class: 'flex flex-1' },
  template: `
    @let item = plan();
    <article hlmCard size="sm" class="flex flex-1">
      <div hlmCardContent class="flex flex-1 flex-col gap-4">
        <div class="flex flex-col gap-1 text-xs text-subtle-foreground">
          <span>#{{ index() }}</span>
          <div class="flex flex-wrap gap-2 font-semibold text-muted-foreground">
            <time data-testid="plan-updated-at" [attr.datetime]="item.updatedAt.toISOString()">{{ item.updatedAt.getTime() | activityStart }}</time>
            <span aria-hidden="true">|</span>
            <span class="wrap-anywhere">{{ item.locationName || '—' }}</span>
          </div>
        </div>
        <h2 class="grow text-lg font-semibold wrap-anywhere">
          @if (planningEnabled()) {
            <a [routerLink]="['/plan', item.id]" class="underline-offset-4 hover:underline">{{ item.name }}</a>
          } @else {
            {{ item.name }}
          }
        </h2>
        <dl class="grid grid-cols-2 gap-3 text-sm tabular-nums sm:grid-cols-4 md:grid-cols-2">
          <div
            appPropertyValue="common.distance"
            [value]="'units.km' | transloco: { value: (item.meters / 1000).toLocaleString(language(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }"></div>
          <div appPropertyValue="common.duration" [value]="item.meters | planDuration: item.speed"></div>
          <div appPropertyValue="activities.averageSpeed" [value]="item.speed.toLocaleString(language(), { minimumFractionDigits: 1 }) + ' km/h'"></div>
          <div appPropertyValue="map.elevationGain" [value]="item.elevationGain === null ? null : ('units.meters' | transloco: { value: item.elevationGain })"></div>
        </dl>
        <div hlmCardAction class="flex items-center gap-2 self-end-safe">
          <button hlmBtn type="button" size="sm" variant="outline" [disabled]="deleting() || exporting()" (click)="exportGpx()">
            <ng-icon name="lucideDownload" aria-hidden="true" />
            {{ 'plan.exportGpx' | transloco }}
          </button>
          <button
            hlmBtn
            type="button"
            size="icon-sm"
            variant="outline"
            [disabled]="deleting() || exporting()"
            [attr.aria-label]="'plan.delete' | transloco: { label: item.name }"
            (click)="deleteRequested.emit()">
            <ng-icon name="lucideTrash" aria-hidden="true" />
          </button>
        </div>
        <footer class="flex min-w-0 items-center justify-end gap-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
          <span class="sr-only">{{ 'activities.importSource' | transloco }}</span>
          <ng-icon name="lucideBox" class="shrink-0 text-gray-500" aria-hidden="true" />
          <span class="truncate" [title]="item.creator">{{ item.creator || ('activities.unknown' | transloco) }}</span>
        </footer>
      </div>
    </article>
  `,
})
export class PlannedActivityCardComponent {
  readonly plan = input.required<PlannedActivitySummary>();
  readonly deleting = input.required<boolean>();
  readonly deleteRequested = output<void>();
  readonly index = input.required<number>();
  readonly #settings = inject(SettingsService);
  protected readonly language = this.#settings.language;
  protected readonly planningEnabled = this.#settings.planningEnabled;
  protected readonly exporting = signal(false);

  protected async exportGpx() {
    if (this.exporting() || this.deleting()) return;
    this.exporting.set(true);
    try {
      if (await window.desktopApi.planning.exportGpx(this.plan().id)) toast.success(translate('plan.gpxExported'));
    } catch {
      toast.error(translate('plan.gpxExportFailed'));
    } finally {
      this.exporting.set(false);
    }
  }
}
