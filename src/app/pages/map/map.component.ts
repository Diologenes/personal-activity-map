import { afterRenderEffect, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import { geoJSON, map, type GeoJSON, type Map as LeafletMap } from 'leaflet';
import { setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'leaflet/dist/leaflet.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ActivityListItem } from '../../../shared/types/activity-list-item';
import { FilterComponent } from './filter/filter.component';
import { ActivitySummaryComponent } from './activity-summary/activity-summary.component';
import { defaultMapDesign, mapThemes } from './themes/map-themes';
import { StatusBoxComponent } from '../../components/status-box/status-box.component';
import { AppStore } from '../../app.store';

setWorkerUrl(workerUrl);

const openStreetMapLink = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
const openFreeMapAttribution = ['<a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>', '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">&copy; OpenMapTiles</a>', `Data from ${openStreetMapLink}`].join(' ');

@Component({
  selector: 'app-map',
  imports: [FilterComponent, ActivitySummaryComponent, StatusBoxComponent],
  host: { class: 'isolate flex flex-1 flex-col' },
  templateUrl: './map.component.html',
})
export class MapComponent {
  private readonly _appStore = inject(AppStore);
  private readonly mapContainer = viewChild<ElementRef<HTMLDivElement>>('mapContainer');
  private readonly mapControls = viewChild.required<ElementRef<HTMLDivElement>>('mapControls');
  private readonly mapView = signal<{ baseMap: LeafletMap; routes: GeoJSON } | null>(null);

  protected readonly filteredActivities = signal<readonly ActivityListItem[]>([]);
  protected readonly activeRoutes = computed(() => this.filteredActivities().filter(({ routeGeoJson }) => routeGeoJson !== null && routeGeoJson.features.length > 0));
  protected readonly loadingState = this._appStore.activityStatus;
  protected readonly mapDesign = signal(defaultMapDesign);

  private readonly activeMapTheme = computed(() => mapThemes[this.mapDesign().theme]);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterRenderEffect(() => {
      const mapContainer = this.mapContainer()?.nativeElement;
      if (!mapContainer) return;
      const baseMap = map(mapContainer, { trackResize: false, preferCanvas: true, maxZoom: 19 }).setView([51.16, 10.45], 6);
      baseMap.attributionControl.setPrefix(false);
      baseMap.zoomControl.setPosition('topright');

      const routes = geoJSON(undefined, { interactive: false }).addTo(baseMap);
      this.mapView.set({ baseMap, routes });

      const resizeObserver = new ResizeObserver(() => baseMap.invalidateSize({ debounceMoveend: true }));
      resizeObserver.observe(mapContainer);

      destroyRef.onDestroy(() => {
        resizeObserver.disconnect();
        baseMap.remove();
      });
    });

    afterRenderEffect(() => {
      const mapView = this.mapView();
      if (!mapView) return;

      const { baseMap, routes } = mapView;

      routes.clearLayers();
      for (const { routeGeoJson } of this.activeRoutes()) {
        if (routeGeoJson) routes.addData(routeGeoJson);
      }

      const bounds = routes.getBounds();
      if (bounds.isValid()) {
        const controlsBounds = this.mapControls().nativeElement.getBoundingClientRect();
        const mapBounds = baseMap.getContainer().getBoundingClientRect();
        const leftInset = controlsBounds.bottom > mapBounds.top ? controlsBounds.right - mapBounds.left : 0;
        baseMap.invalidateSize({ debounceMoveend: true });
        baseMap.fitBounds(bounds, { paddingTopLeft: [leftInset + 24, 24], paddingBottomRight: [24, 24], maxZoom: 16 });
      }
    });

    afterRenderEffect((onCleanup) => {
      const mapView = this.mapView();
      if (!mapView) return;

      const { baseMap } = mapView;
      const { style, designAttribution } = this.activeMapTheme();
      const background = maplibreGL({
        style,
        attributionControl: { customAttribution: designAttribution ? `${openFreeMapAttribution} · ${designAttribution}` : openFreeMapAttribution },
      }).addTo(baseMap);
      onCleanup(() => background.remove());
    });

    afterRenderEffect(() => {
      const mapView = this.mapView();
      if (!mapView) return;

      const { baseMap, routes } = mapView;
      const { routeColorVariable } = this.activeMapTheme();
      const color = getComputedStyle(baseMap.getContainer()).getPropertyValue(routeColorVariable).trim();
      const routeStyle = { color, weight: this.mapDesign().routeWeight };
      routes.options.style = routeStyle;
      routes.setStyle(routeStyle);
    });
  }
}
