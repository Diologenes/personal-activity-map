import { afterRenderEffect, Component, computed, ElementRef, inject, input, resource, signal, viewChild, ViewContainerRef } from '@angular/core';
import { Router } from '@angular/router';
import { translate, TranslocoPipe } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmDialog, HlmDialogContent, HlmDialogPortal } from '@spartan-ng/helm/dialog';
import type { CompletedActivityListItem } from '../../../shared/types/completed-activity-list-item';
import { AppStore } from '../../app.store';
import { MapStyleControlComponent } from '../../components/map-style-control/map-style-control.component';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';
import { SettingsService } from '../../services/settings.service';
import { ActivityDetailsComponent } from './activity-details/activity-details.component';
import { ActivityMap } from './activity-map/activity-map';
import { explorerTiles } from './activity-map/explorer-tiles';
import { ActivitySummaryComponent } from './activity-summary/activity-summary.component';
import { FilterComponent } from './filter/filter.component';
import { RouteEndpointLabelsComponent } from './route-endpoint-labels/route-endpoint-labels.component';
import { StartPlannedActivityPopupComponent } from './start-planned-activity-popup/start-planned-activity-popup.component';

@Component({
  selector: 'app-map',
  imports: [
    RouteEndpointLabelsComponent,
    TranslocoPipe,
    MapStyleControlComponent,
    FilterComponent,
    ActivitySummaryComponent,
    StatusBoxComponent,
    HlmDialog,
    HlmDialogContent,
    HlmDialogPortal,
    ActivityDetailsComponent,
  ],
  host: { class: 'isolate flex flex-1 flex-col', '[attr.data-map-theme]': 'mapTheme()' },
  templateUrl: './map.component.html',
})
export class MapComponent {
  readonly activityId = input<string | undefined>(undefined, { alias: 'activity' });
  readonly #router = inject(Router);
  readonly #appStore = inject(AppStore);
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly popupHost = viewChild.required('popupHost', { read: ViewContainerRef });
  private readonly filter = viewChild.required(FilterComponent);
  private readonly mapControls = viewChild.required<ElementRef<HTMLDivElement>>('mapControls');
  private readonly routeDetails = viewChild<ElementRef<HTMLDivElement>>('routeDetails');
  readonly #activityMap = signal<ActivityMap | null>(null);

  protected readonly selectedActivity = computed(() => {
    const id = this.activityId();
    return id ? this.#appStore.completedActivities().find((activity) => String(activity.id) === id) : undefined;
  });

  protected readonly filteredActivities = signal<readonly CompletedActivityListItem[]>([]);
  protected readonly activitiesWithRoutes = computed(() => this.filteredActivities().filter((activity) => activity.simplifiedRoute?.coordinates.length));
  protected readonly showTiles = signal(false);
  protected readonly tiles = computed(() => (this.showTiles() ? explorerTiles(this.activitiesWithRoutes()) : null));
  protected readonly loadingState = this.#appStore.activityStatus;
  protected readonly mapReady = signal(false);
  readonly #settings = inject(SettingsService);
  protected readonly mapTheme = this.#settings.mapTheme;

  protected readonly planningEnabled = this.#settings.planningEnabled;
  protected readonly showPlanned = signal(false);
  readonly #plannedRoutes = resource({
    params: () => (this.showPlanned() ? true : undefined),
    loader: () => window.desktopApi.planning.routes(),
  });

  protected openActivity(activity: number): void {
    this.#activityMap()?.closeStartPopup();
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
        (id) => void this.#router.navigate(['/plan', id]),
        (location, popup) => {
          if (this.activityId() || !this.planningEnabled()) return;
          const ref = this.popupHost().createComponent(StartPlannedActivityPopupComponent);
          ref.instance.start.subscribe(() => {
            popup.remove();
            void this.#router.navigate(['/plan'], { info: location });
          });
          return popup.render(ref);
        },
      );
      this.#activityMap.set(activityMap);

      onCleanup(() => {
        this.mapReady.set(false);
        this.#activityMap.set(null);
        activityMap.destroy();
      });
    });

    afterRenderEffect(() => this.#activityMap()?.setRoutes(this.#appStore.visibleCompletedActivities()));

    afterRenderEffect(() => {
      const activityMap = this.#activityMap();
      if (!activityMap) return;

      activityMap.showRoutes(this.activitiesWithRoutes(), this.mapControls().nativeElement, this.routeDetails()?.nativeElement);
    });

    afterRenderEffect(() => {
      if (this.#plannedRoutes.error()) {
        toast.error(translate('nav.loadFailed'));
        this.showPlanned.set(false);
        return;
      }
      this.#activityMap()?.setPlannedRoutes(this.#plannedRoutes.value() ?? [], this.planningEnabled());
    });
    afterRenderEffect(() => this.#activityMap()?.setTiles(this.tiles()));
    afterRenderEffect(() => this.#activityMap()?.setDesign(this.#settings.mapDesign(this.filter().routeWeight())));
  }
}
