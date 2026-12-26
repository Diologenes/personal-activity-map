import type { FeatureCollection, MultiLineString } from 'geojson';
import {
  type LngLat,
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
import { addRouteEndpointLabels, type EndpointElements } from './route-endpoint-labels';
import { baseMapStyle, defaultMapDesign, dialogUniqueRouteWeight, mapThemes, type MapDesign, type MapThemeConfig } from './themes/map-themes';

setWorkerUrl(workerUrl);

const emptyRoutes: FeatureCollection<MultiLineString> = { type: 'FeatureCollection', features: [] };
const isHovered: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];

function getRouteBounds(route: MultiLineString): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const segment of route.coordinates) {
    for (const [lng, lat] of segment) bounds.extend([lng, lat]);
  }
  return bounds;
}

abstract class RouteMap {
  protected readonly map: MapLibreMap;
  protected routes = emptyRoutes;
  protected routeFilter: FilterSpecification = true;
  protected activeTheme: MapThemeConfig = mapThemes[defaultMapDesign.theme];
  #lineWidth = defaultMapDesign.routeWeight;

  #endpointLabels: Marker[] = [];
  readonly #elements: EndpointElements;

  protected constructor(container: HTMLElement, elements: EndpointElements, zoomPosition: 'top-left' | 'top-right') {
    this.#elements = elements;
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
    this.map.addControl(new NavigationControl({ showCompass: false }), zoomPosition);

    this.map.on('style.load', () => {
      this.map.addSource('routes', { type: 'geojson', data: this.routes });
      this.#applyTheme();
    });
  }

  setDesign(design: MapDesign): void {
    const theme = mapThemes[design.theme];
    this.#lineWidth = design.routeWeight;
    if (this.activeTheme !== theme) {
      this.activeTheme = theme;
      if (this.map.getSource('routes')) this.#applyTheme();
    } else if (this.map.getLayer('routes')) {
      this.map.setPaintProperty('routes', 'line-width', this.#routeWidth());
    }
  }

  protected setEndpoints(route: MultiLineString | null): void {
    for (const label of this.#endpointLabels) label.remove();
    this.#endpointLabels = route ? addRouteEndpointLabels(this.map, route, this.#elements) : [];
  }

  destroy(): void {
    this.setEndpoints(null);
    this.map.remove();
  }

  #applyTheme(): void {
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
        'line-width': this.#routeWidth(),
      },
    });
    this.addOverlays();
  }

  protected addOverlays(): void {}

  #routeWidth(): ExpressionSpecification {
    return ['case', isHovered, this.#lineWidth + 2, this.#lineWidth];
  }

  protected fitRoutes(bounds: LngLatBounds, horizontalPadding: number, leftInset = 0, bottomInset = 0): void {
    if (bounds.isEmpty()) return;
    this.map.fitBounds(bounds, {
      padding: { left: leftInset + horizontalPadding, top: 24, right: horizontalPadding, bottom: bottomInset + 24 },
      maxZoom: 15,
      animate: false,
    });
  }
}

export class ActivityMap extends RouteMap {
  readonly #routeBounds = new Map<number, LngLatBounds>();
  #hoveredId?: number;
  #hasSingleRoute = false;

  constructor(container: HTMLElement, elements: EndpointElements, onLoad: () => void, onRouteClick: (activityId: number) => void) {
    super(container, elements, 'top-right');
    this.map.once('load', onLoad);
    this.map.on('mousemove', ({ point }) => this.#hoverRoute(this.#routeAt(point)));
    this.map.on('mouseout', () => this.#hoverRoute(undefined));
    this.map.on('click', ({ point }) => {
      const id = this.#routeAt(point);
      if (id !== undefined) onRouteClick(id);
    });
  }

  setRoutes(activities: readonly ActivityListItem[]): void {
    this.#routeBounds.clear();
    const features: FeatureCollection<MultiLineString>['features'] = [];
    for (const { id, simplifiedRoute } of activities) {
      if (!simplifiedRoute?.coordinates.length) continue;

      features.push({ type: 'Feature', id, properties: {}, geometry: simplifiedRoute });
      this.#routeBounds.set(id, getRouteBounds(simplifiedRoute));
    }
    this.routes = { type: 'FeatureCollection', features };
    void this.map.getSource<GeoJSONSource>('routes')?.setData(this.routes);
  }

  showRoutes(activities: readonly ActivityListItem[], controls: HTMLElement, routeDetails?: HTMLElement): void {
    this.#hoverRoute(undefined);
    this.#hasSingleRoute = activities.length === 1;
    const ids = activities.map(({ id }) => id);
    if (ids.length === 0) this.routeFilter = false;
    else if (ids.length === this.routes.features.length) this.routeFilter = true;
    else this.routeFilter = ['match', ['id'], ids, true, false];
    if (this.map.getLayer('routes')) this.map.setFilter('routes', this.routeFilter);

    this.setEndpoints(this.#hasSingleRoute ? activities[0].simplifiedRoute : null);

    const bounds = new LngLatBounds();
    for (const id of ids) {
      const routeBounds = this.#routeBounds.get(id);
      if (routeBounds) bounds.extend(routeBounds);
    }

    const controlsBounds = controls.getBoundingClientRect();
    const mapBounds = this.map.getContainer().getBoundingClientRect();
    const leftInset = controlsBounds.bottom > mapBounds.top ? controlsBounds.right - mapBounds.left : 0;
    const detailsBounds = routeDetails?.getBoundingClientRect();
    const bottomInset = detailsBounds ? Math.max(0, mapBounds.bottom - detailsBounds.top) : 0;
    this.map.resize();
    this.fitRoutes(bounds, this.#hasSingleRoute ? 40 : 24, leftInset, bottomInset);
  }

  #routeAt({ x, y }: Point): number | undefined {
    if (!this.map.getLayer('routes')) return;
    const [route] = this.map.queryRenderedFeatures(
      [
        [x - 5, y - 5],
        [x + 5, y + 5],
      ],
      { layers: ['routes'] },
    );
    return typeof route?.id === 'number' ? route.id : undefined;
  }

  #hoverRoute(id: number | undefined): void {
    if (this.#hoveredId === id) return;
    if (!this.#hasSingleRoute) {
      if (this.#hoveredId !== undefined) this.map.removeFeatureState({ source: 'routes', id: this.#hoveredId }, 'hover');
      if (id !== undefined) this.map.setFeatureState({ source: 'routes', id }, { hover: true });
    }
    this.#hoveredId = id;
    this.map.getCanvas().style.cursor = id === undefined ? '' : 'pointer';
  }
}

export class ActivityDetailMap extends RouteMap {
  readonly #profileMarker: Marker;

  constructor(container: HTMLElement, route: MultiLineString, tooltip: HTMLElement, elements: EndpointElements) {
    super(container, elements, 'top-left');
    this.routes = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: route }] };
    this.setEndpoints(route);
    const bounds = getRouteBounds(route);
    this.map.on('resize', () => this.fitRoutes(bounds, 40));
    this.map.resize();

    this.#profileMarker = new Marker({ element: tooltip, anchor: 'bottom', offset: [0, -12] }).setLngLat(this.map.getCenter()).addTo(this.map);
  }

  #uniqueSections: MultiLineString | null = null;

  setUniqueSections(geometry: MultiLineString | null) {
    this.#uniqueSections = geometry?.coordinates.length ? geometry : null;
    if (!this.map.getLayer('routes')) return;
    if (this.map.getLayer('unique-sections')) this.map.removeLayer('unique-sections');
    this.addOverlays();
  }

  protected override addOverlays() {
    if (!this.#uniqueSections) return;
    const source = this.map.getSource<GeoJSONSource>('unique-sections');
    if (source) void source.setData(this.#uniqueSections);
    else this.map.addSource('unique-sections', { type: 'geojson', data: this.#uniqueSections });
    this.map.addLayer({
      id: 'unique-sections',
      type: 'line',
      source: 'unique-sections',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': getComputedStyle(this.map.getContainer()).getPropertyValue(this.activeTheme.routeUniqueColorVariable).trim(), 'line-width': dialogUniqueRouteWeight },
    });
  }

  setProfilePosition(position: LngLat): void {
    this.#profileMarker.setLngLat(position);
  }

  override destroy(): void {
    this.#profileMarker.remove();
    super.destroy();
  }
}
