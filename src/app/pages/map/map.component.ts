import { NgTemplateOutlet } from '@angular/common';
import { afterRenderEffect, Component, computed, ElementRef, inject, resource, signal, viewChild } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import type { ActivityListItem } from '../../../shared/types/activity-list-item';
import { AppStore } from '../../app.store';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';
import { ActivityService } from '../../services/activity.service';
import { ActivityMap } from './activity-map';
import { ActivitySummaryComponent } from './activity-summary/activity-summary.component';
import { ElevationProfileComponent } from './elevation-profile/elevation-profile.component';
import { FilterComponent } from './filter/filter.component';
import { defaultMapDesign, mapThemes } from './themes/map-themes';

@Component({
  selector: 'app-map',
  imports: [FilterComponent, ActivitySummaryComponent, StatusBoxComponent, ElevationProfileComponent, HlmButton, NgIcon, NgTemplateOutlet],
  providers: [provideIcons({ lucideX })],
  host: { class: 'isolate flex flex-1 flex-col' },
  templateUrl: './map.component.html',
})
export class MapComponent {
  private readonly appStore = inject(AppStore);
  private readonly activityService = inject(ActivityService);
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly filter = viewChild.required(FilterComponent);
  private readonly mapControls = viewChild.required<ElementRef<HTMLDivElement>>('mapControls');
  private readonly routeDetails = viewChild<ElementRef<HTMLDivElement>>('routeDetails');
  protected readonly elevationProfile = viewChild(ElevationProfileComponent);
  private readonly activityMap = signal<ActivityMap | null>(null);

  protected readonly filteredActivities = signal<readonly ActivityListItem[]>([]);
  protected readonly selectedActivity = signal<ActivityListItem | null>(null);
  protected readonly selectedRoute = resource({
    params: () => {
      const activity = this.selectedActivity();
      return activity?.simplifiedRoute ? activity.id : undefined;
    },
    loader: ({ params }) => this.activityService.getRoute(params),
    defaultValue: null,
  });
  protected readonly activitiesWithRoutes = computed(() => this.filteredActivities().filter((activity) => activity.simplifiedRoute?.coordinates.length));
  protected readonly loadingState = this.appStore.activityStatus;
  protected readonly mapReady = signal(false);
  protected readonly mapDesign = signal(defaultMapDesign);

  constructor() {
    afterRenderEffect((onCleanup) => {
      const container = this.mapContainer()?.nativeElement;
      if (!container) return;

      const activityMap = new ActivityMap(container, () => this.mapReady.set(true));
      this.activityMap.set(activityMap);

      onCleanup(() => {
        this.mapReady.set(false);
        this.activityMap.set(null);
        activityMap.destroy();
      });
    });

    afterRenderEffect(() => this.activityMap()?.setRoutes(this.appStore.visibleActivities()));

    afterRenderEffect(() => {
      const activityMap = this.activityMap();
      if (!activityMap) return;

      const activities = this.activitiesWithRoutes();
      const controls = this.mapControls().nativeElement;
      const onRouteClick = this.selectedActivity() ? undefined : (activityId: number) => this.filter().selectActivity(activityId);
      activityMap.showRoutes(activities, controls, this.routeDetails()?.nativeElement, this.selectedRoute.value(), onRouteClick);
    });

    afterRenderEffect(() => {
      const { theme, routeWeight } = this.mapDesign();
      this.activityMap()?.setDesign(mapThemes[theme], routeWeight);
    });

    afterRenderEffect(() => {
      this.activityMap()?.setProfilePoint(this.elevationProfile()?.hoveredPoint() ?? null);
    });
  }
}
