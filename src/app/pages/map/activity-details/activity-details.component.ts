import { TranslocoPipe } from '@jsverse/transloco';
import { afterRenderEffect, Component, computed, ElementRef, inject, input, linkedSignal, resource, signal, viewChild } from '@angular/core';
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
import { ActivityDistancePipe } from '../../../pipes/activity-distance.pipe';
import { ActivityDurationPipe } from '../../../pipes/activity-duration.pipe';
import { PropertyValueComponent } from '../../../components/property-value/property-value.component';
import { ActivityStartPipe } from '../../../pipes/activity-start.pipe';
import { ProfileTooltipComponent } from '../profile-tooltip/profile-tooltip.component';
import type { ElevationPoint } from '../elevation-profile/elevation-profile';
import { ElevationProfileComponent } from '../elevation-profile/elevation-profile.component';
import { dialogRouteWeight, mapThemes, type MapTheme } from '../themes/map-themes';

import { RouteEndpointLabelsComponent } from '../route-endpoint-labels/route-endpoint-labels.component';

@Component({
  selector: 'app-activity-details',
  providers: [provideIcons({ lucideCircleQuestionMark, lucideRoad })],
  imports: [
    RouteEndpointLabelsComponent,
    TranslocoPipe,
    NgIcon,
    ActivityDistancePipe,
    ActivityDurationPipe,
    PropertyValueComponent,
    ActivityStartPipe,
    ElevationProfileComponent,
    ProfileTooltipComponent,
    StatusBoxComponent,
    HlmToggle,
    HlmTooltip,
    HlmDialogTitle,
  ],
  host: { class: 'relative isolate flex min-h-0 min-w-0 flex-col overflow-hidden' },
  templateUrl: './activity-details.component.html',
})
export class ActivityDetailsComponent {
  readonly activity = input.required<ActivityListItem>();

  protected readonly speedFormat = new Intl.NumberFormat(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  protected readonly round = Math.round;
  readonly theme = input.required<MapTheme>();

  readonly #activityService = inject(ActivityService);
  private readonly container = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly tooltip = viewChild(ProfileTooltipComponent, { read: ElementRef<HTMLElement> });
  private readonly endpointLabels = viewChild(RouteEndpointLabelsComponent);
  readonly #map = signal<ActivityDetailMap | null>(null);

  protected readonly route = resource({
    params: () => this.activity().id,
    loader: ({ params }) => this.#activityService.getRoute(params),
    defaultValue: null,
  });

  protected readonly hoveredPoint = linkedSignal({ source: this.route.value, computation: (): ElevationPoint | null => null });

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
      const labels = this.endpointLabels();
      const container = this.container()?.nativeElement;
      const geometry = this.geometry();
      const tooltip = this.tooltip()?.nativeElement;
      if (!labels || !container || !geometry || !tooltip) return;

      const map = new ActivityDetailMap(container, geometry, tooltip, labels.elements);
      this.#map.set(map);
      onCleanup(() => {
        this.#map.set(null);
        map.destroy();
      });
    });

    afterRenderEffect(() => this.#map()?.setDesign({ theme: this.theme(), routeWeight: dialogRouteWeight }));
    afterRenderEffect(() => this.#map()?.setUniqueSections(this.sections.hasValue() ? this.sections.value().geometry : null));
    afterRenderEffect(() => {
      const point = this.hoveredPoint();
      if (point) this.#map()?.setProfilePosition(point.position);
    });
  }
}
