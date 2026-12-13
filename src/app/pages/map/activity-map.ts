import type { FeatureCollection, MultiLineString } from 'geojson';
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type ExpressionSpecification,
  type FilterSpecification,
  type GeoJSONSource,
  type Point,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { ActivityListItem } from '../../../shared/types/activity-list-item';
import type { ActivityRoute } from '../../../shared/types/activity-route';
import { ActivityDistancePipe } from '../../pipes/activity-distance.pipe';
import type { ElevationPoint } from './elevation-profile/elevation-profile';
import { addRouteEndpointLabels } from './route-endpoint-labels';
import { baseMapStyle, defaultMapDesign, mapThemes, type MapThemeConfig } from './themes/map-themes';

setWorkerUrl(workerUrl);

const emptyRoutes: FeatureCollection<MultiLineString> = { type: 'FeatureCollection', features: [] };
const activityDistance = new ActivityDistancePipe();
const isHovered: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];

function getRouteBounds(route: MultiLineString): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const segment of route.coordinates) {
    for (const [lng, lat] of segment) bounds.extend([lng, lat]);
  }
  return bounds;
}

function formatElapsedTime(elapsedTime: number | null): string {
  if (elapsedTime === null) return '—';

  const seconds = Math.floor(elapsedTime);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
}

export class ActivityMap {
  private readonly map: MapLibreMap;
  private readonly profileMarker: Marker;
  private endpointLabels: Marker[] = [];
  private readonly routeBounds = new Map<number, LngLatBounds>();
  private routes = emptyRoutes;
  private detailRoute: MultiLineString | null = null;
  private routeFilter: FilterSpecification = true;
  private onRouteClick?: (activityId: number) => void;
  private hoveredId?: number;
  private hasSingleRoute = false;
  private activeTheme: MapThemeConfig = mapThemes[defaultMapDesign.theme];
  private lineWidth = defaultMapDesign.routeWeight;

  constructor(container: HTMLElement, onLoad: () => void) {
    // At the same scale MapLibre's 512px tiles are one zoom level below 256px tiles.
    this.map = new MapLibreMap({
      container,
      style: baseMapStyle,
      center: [10.45, 51.16],
      zoom: 5,
      maxZoom: 18,
      dragRotate: false,
      touchPitch: false,
      attributionControl: {},
    });
    this.map.touchZoomRotate.disableRotation();
    this.map.keyboard.disableRotation();
    this.map.addControl(new NavigationControl({ showCompass: false }), 'top-right');

    const tooltip = document.createElement('div');
    tooltip.className = 'route-profile-tooltip';
    this.profileMarker = new Marker({ element: tooltip, anchor: 'bottom', offset: [0, -12] });

    this.map.once('load', onLoad);
    this.map.on('style.load', () => {
      this.map.addSource('routes', { type: 'geojson', data: this.routes });
      this.map.addSource('detail-route', { type: 'geojson', data: this.detailRoute ?? emptyRoutes });
      this.applyTheme();
    });
    this.map.on('mousemove', ({ point }) => this.hoverRoute(this.routeAt(point)));
    this.map.on('mouseout', () => this.hoverRoute(undefined));
    this.map.on('click', ({ point }) => {
      const id = this.routeAt(point);
      if (id !== undefined) this.onRouteClick?.(id);
    });
  }

  setRoutes(activities: readonly ActivityListItem[]): void {
    this.routeBounds.clear();
    const features: FeatureCollection<MultiLineString>['features'] = [];
    for (const { id, simplifiedRoute } of activities) {
      if (!simplifiedRoute?.coordinates.length) continue;

      features.push({ type: 'Feature', id, properties: {}, geometry: simplifiedRoute });
      this.routeBounds.set(id, getRouteBounds(simplifiedRoute));
    }
    this.routes = { type: 'FeatureCollection', features };
    void this.map.getSource<GeoJSONSource>('routes')?.setData(this.routes);
  }

  showRoutes(
    activities: readonly ActivityListItem[],
    controls: HTMLElement,
    routeDetails: HTMLElement | undefined,
    original: ActivityRoute | null,
    onRouteClick?: (activityId: number) => void,
  ): void {
    this.hoverRoute(undefined);
    this.onRouteClick = onRouteClick;
    this.hasSingleRoute = activities.length === 1;

    // Keep the overview in the worker when opening or closing a single activity.
    if (original || this.detailRoute) {
      this.detailRoute = original ? { type: 'MultiLineString', coordinates: original.features.map(({ geometry }) => geometry.coordinates) } : null;
      void this.map.getSource<GeoJSONSource>('detail-route')?.setData(this.detailRoute ?? emptyRoutes);
    }

    const ids = activities.map(({ id }) => id);
    if (this.detailRoute || ids.length === 0) this.routeFilter = false;
    else if (ids.length === this.routes.features.length) this.routeFilter = true;
    else this.routeFilter = ['match', ['id'], ids, true, false];
    if (this.map.getLayer('routes')) this.map.setFilter('routes', this.routeFilter);

    for (const label of this.endpointLabels) label.remove();
    const route = this.detailRoute ?? (this.hasSingleRoute ? activities[0].simplifiedRoute : null);
    this.endpointLabels = route ? addRouteEndpointLabels(this.map, route) : [];

    const bounds = new LngLatBounds();
    if (this.detailRoute) {
      bounds.extend(getRouteBounds(this.detailRoute));
    } else {
      for (const id of ids) {
        const routeBounds = this.routeBounds.get(id);
        if (routeBounds) bounds.extend(routeBounds);
      }
    }
    if (!bounds.isEmpty()) this.fitRoutes(bounds, controls, routeDetails);
  }

  setDesign(theme: MapThemeConfig, lineWidth: number): void {
    this.lineWidth = lineWidth;
    if (this.activeTheme !== theme) {
      this.hoverRoute(undefined);
      this.activeTheme = theme;
      if (this.map.getSource('routes')) this.applyTheme();
    } else if (this.map.getLayer('routes')) {
      this.map.setPaintProperty('routes', 'line-width', this.routeWidth());
      this.map.setPaintProperty('detail-route', 'line-width', this.lineWidth);
    }
  }

  setProfilePoint(point: ElevationPoint | null): void {
    if (!point) {
      this.profileMarker.remove();
      return;
    }

    const { position, elapsedTime, elevation, distance } = point;
    const tooltip = this.profileMarker.getElement();
    tooltip.textContent = `${formatElapsedTime(elapsedTime)} · ${Math.round(elevation)} m · ${activityDistance.transform(distance)}`;
    this.profileMarker.setLngLat(position);
    if (!tooltip.isConnected) this.profileMarker.addTo(this.map);
  }

  destroy(): void {
    this.map.remove();
  }

  private applyTheme(): void {
    // Replacing the whole style would send every GPS point back to the worker.
    for (const id of this.map.getLayersOrder()) this.map.removeLayer(id);
    const theme = this.activeTheme;
    for (const layer of theme.layers) this.map.addLayer(layer);

    const styles = getComputedStyle(this.map.getContainer());
    const color = styles.getPropertyValue(theme.routeColorVariable).trim();
    const hoverColor = styles.getPropertyValue(theme.routeHoverColorVariable).trim();
    const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
    this.map.addLayer({
      id: 'routes',
      type: 'line',
      source: 'routes',
      filter: this.routeFilter,
      layout,
      paint: {
        'line-color': ['case', isHovered, hoverColor, color],
        'line-width': this.routeWidth(),
      },
    });
    this.map.addLayer({
      id: 'detail-route',
      type: 'line',
      source: 'detail-route',
      layout,
      paint: { 'line-color': color, 'line-width': this.lineWidth },
    });
  }

  private routeWidth(): ExpressionSpecification {
    return ['case', isHovered, this.lineWidth + 2, this.lineWidth];
  }

  private routeAt({ x, y }: Point): number | undefined {
    if (!this.onRouteClick || !this.map.getLayer('routes')) return;
    const [route] = this.map.queryRenderedFeatures(
      [
        [x - 5, y - 5],
        [x + 5, y + 5],
      ],
      { layers: ['routes'] },
    );
    return typeof route?.id === 'number' ? route.id : undefined;
  }

  private hoverRoute(id: number | undefined): void {
    if (this.hoveredId === id) return;
    if (!this.hasSingleRoute) {
      if (this.hoveredId !== undefined) this.map.removeFeatureState({ source: 'routes', id: this.hoveredId }, 'hover');
      if (id !== undefined) this.map.setFeatureState({ source: 'routes', id }, { hover: true });
    }
    this.hoveredId = id;
    this.map.getCanvas().style.cursor = id === undefined ? '' : 'pointer';
  }

  private fitRoutes(bounds: LngLatBounds, controls: HTMLElement, routeDetails?: HTMLElement): void {
    const controlsBounds = controls.getBoundingClientRect();
    const mapBounds = this.map.getContainer().getBoundingClientRect();
    const leftInset = controlsBounds.bottom > mapBounds.top ? controlsBounds.right - mapBounds.left : 0;
    const detailsBounds = routeDetails?.getBoundingClientRect();
    const bottomInset = detailsBounds ? Math.max(0, mapBounds.bottom - detailsBounds.top) : 0;
    const horizontalPadding = this.hasSingleRoute ? 40 : 24;

    this.map.resize();
    this.map.fitBounds(bounds, {
      padding: { left: leftInset + horizontalPadding, top: 24, right: horizontalPadding, bottom: bottomInset + 24 },
      maxZoom: 15,
      animate: false,
    });
  }
}
