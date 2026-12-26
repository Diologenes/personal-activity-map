import { TranslocoPipe } from '@jsverse/transloco';
import { afterRenderEffect, Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { HlmDialog, HlmDialogContent, HlmDialogPortal } from '@spartan-ng/helm/dialog';
import type { ActivityListItem } from '../../../shared/types/activity-list-item';
import { AppStore } from '../../app.store';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';
import { ActivityDetailsComponent } from './activity-details/activity-details.component';
import { explorerTiles } from './activity-map/explorer-tiles';
import { ActivityMap } from './activity-map/activity-map';
import { ActivitiesSummaryComponent } from './activities-summary/activities-summary.component';
import { FilterComponent } from './filter/filter.component';
import { ActivitySummaryComponent } from './activity-summary/activity-summary.component';
import { SettingsService } from '../../services/settings.service';

import { RouteEndpointLabelsComponent } from './route-endpoint-labels/route-endpoint-labels.component';

@Component({
  selector: 'app-map',
  imports: [
    RouteEndpointLabelsComponent,
    TranslocoPipe,
    FilterComponent,
    ActivitiesSummaryComponent,
    ActivitySummaryComponent,
    StatusBoxComponent,
    HlmDialog,
    HlmDialogContent,
    HlmDialogPortal,
    ActivityDetailsComponent,
  ],
  host: { class: 'isolate flex flex-1 flex-col' },
  templateUrl: './map.component.html',
})
export class MapComponent {
  readonly activityId = input<string | undefined>(undefined, { alias: 'activity' });
  readonly #router = inject(Router);
  readonly #appStore = inject(AppStore);
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly filter = viewChild.required(FilterComponent);
  private readonly mapControls = viewChild.required<ElementRef<HTMLDivElement>>('mapControls');
  private readonly routeDetails = viewChild<ElementRef<HTMLDivElement>>('routeDetails');
  readonly #activityMap = signal<ActivityMap | null>(null);

  protected readonly selectedActivity = computed(() => {
    const id = this.activityId();
    return id ? this.#appStore.activities().find((activity) => String(activity.id) === id) : undefined;
  });

  protected readonly filteredActivities = signal<readonly ActivityListItem[]>([]);
  protected readonly activitiesWithRoutes = computed(() => this.filteredActivities().filter((activity) => activity.simplifiedRoute?.coordinates.length));
  protected readonly showTiles = signal(false);
  protected readonly tiles = computed(() => (this.showTiles() ? explorerTiles(this.activitiesWithRoutes()) : null));
  protected readonly loadingState = this.#appStore.activityStatus;
  protected readonly mapReady = signal(false);
  protected readonly mapTheme = inject(SettingsService).mapTheme;

  protected openActivity(activity: number): void {
    void this.#router.navigate(['/'], { queryParams: { activity } });
  }

  protected closeActivity(): void {
    if (this.activityId()) void this.#router.navigate(['/'], { replaceUrl: true });
  }

  private readonly endpointLabels = viewChild(RouteEndpointLabelsComponent);

  constructor() {
    afterRenderEffect((onCleanup) => {
      const labels = this.endpointLabels();
      const container = this.mapContainer()?.nativeElement;
      if (!labels || !container) return;

      const activityMap = new ActivityMap(
        container,
        labels.elements,
        () => this.mapReady.set(true),
        (id) => this.openActivity(id),
      );
      this.#activityMap.set(activityMap);

      onCleanup(() => {
        this.mapReady.set(false);
        this.#activityMap.set(null);
        activityMap.destroy();
      });
    });

    afterRenderEffect(() => this.#activityMap()?.setRoutes(this.#appStore.visibleActivities()));

    afterRenderEffect(() => {
      const activityMap = this.#activityMap();
      if (!activityMap) return;

      activityMap.showRoutes(this.activitiesWithRoutes(), this.mapControls().nativeElement, this.routeDetails()?.nativeElement);
    });

    afterRenderEffect(() => this.#activityMap()?.setTiles(this.tiles()));
    afterRenderEffect(() => this.#activityMap()?.setDesign({ theme: this.mapTheme(), routeWeight: this.filter().routeWeight() }));
  }
}
