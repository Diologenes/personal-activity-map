import { TranslocoPipe } from '@jsverse/transloco';
import { afterRenderEffect, Component, computed, ElementRef, inject, input, resource, signal, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleQuestionMark, lucideRoad } from '@ng-icons/lucide';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { HlmToggle } from '@spartan-ng/helm/toggle';
import { HlmDialogTitle } from '@spartan-ng/helm/dialog';
import type { MultiLineString } from 'geojson';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { AppStore } from '../../../app.store';
import { StatusBoxComponent } from '../../../components/status-box/status-box.component';
import { uniqueSections } from './unique-sections';
import { SettingsService } from '../../../services/settings.service';
import { ActivityService } from '../../../services/activity.service';
import { ActivityDetailMap } from '../activity-map';
import { ActivitySummaryComponent } from '../activity-summary/activity-summary.component';
import { ElevationProfileComponent } from '../elevation-profile/elevation-profile.component';
import { dialogRouteWeight, mapThemes, type MapTheme } from '../themes/map-themes';

@Component({
  selector: 'app-activity-details',
  providers: [provideIcons({ lucideCircleQuestionMark, lucideRoad })],
  imports: [TranslocoPipe, NgIcon, ActivitySummaryComponent, ElevationProfileComponent, StatusBoxComponent, HlmToggle, HlmTooltip, HlmDialogTitle],
  host: { class: 'relative isolate flex min-h-0 min-w-0 flex-col overflow-hidden' },
  templateUrl: './activity-details.component.html',
})
export class ActivityDetailsComponent {
  readonly activity = input.required<ActivityListItem>();
  readonly theme = input.required<MapTheme>();

  readonly #activityService = inject(ActivityService);
  private readonly container = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly profile = viewChild(ElevationProfileComponent);
  readonly #map = signal<ActivityDetailMap | null>(null);

  protected readonly route = resource({
    params: () => this.activity().id,
    loader: ({ params }) => this.#activityService.getRoute(params),
    defaultValue: null,
  });

  protected readonly geometry = computed<MultiLineString | null>(() => {
    const route = this.route.value();
    if (route?.features.length) return { type: 'MultiLineString', coordinates: route.features.map(({ geometry }) => geometry.coordinates) };

    const fallback = this.activity().simplifiedRoute;
    return fallback?.coordinates.length ? fallback : null;
  });

  readonly #activities = inject(AppStore).activities;
  protected readonly uniqueColor = computed(() => `var(${mapThemes[this.theme()].routeUniqueColorVariable})`);
  protected readonly settings = inject(SettingsService);
  protected readonly sections = resource({
    params: () => {
      const geometry = this.geometry();
      return this.settings.showUniqueSections() && geometry ? { id: this.activity().id, geometry, activities: this.#activities() } : undefined;
    },
    loader: ({ params, abortSignal }) => uniqueSections(params.id, params.geometry, params.activities, (id) => this.#activityService.getRoute(id), abortSignal),
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const container = this.container()?.nativeElement;
      const geometry = this.geometry();
      if (!container || !geometry) return;

      const map = new ActivityDetailMap(container, geometry);
      this.#map.set(map);
      onCleanup(() => {
        this.#map.set(null);
        map.destroy();
      });
    });

    afterRenderEffect(() => this.#map()?.setDesign({ theme: this.theme(), routeWeight: dialogRouteWeight }));
    afterRenderEffect(() => this.#map()?.setUniqueSections(this.sections.hasValue() ? this.sections.value().geometry : null));
    afterRenderEffect(() => this.#map()?.setProfilePoint(this.profile()?.hoveredPoint() ?? null));
  }
}
