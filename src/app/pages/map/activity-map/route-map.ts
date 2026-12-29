import type { FeatureCollection, MultiLineString } from 'geojson';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type ExpressionSpecification, type FilterSpecification, type LngLat } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { applyContours } from './contours';
import { applyHillshade } from './hillshade';
import { TerrainControl } from './terrain';
import { addRouteEndpointLabels, type EndpointElements } from './route-endpoint-labels';
import { baseMapStyle, defaultMapDesign, mapThemes, type MapDesign, type MapThemeConfig } from '../themes/map-themes';

setWorkerUrl(workerUrl);

const isHovered: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];

export function getRouteBounds(route: MultiLineString): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const segment of route.coordinates) {
    for (const [lng, lat] of segment) bounds.extend([lng, lat]);
  }
  return bounds;
}

export abstract class RouteMap {
  protected readonly map: MapLibreMap;
  protected routes: FeatureCollection<MultiLineString> = { type: 'FeatureCollection', features: [] };
  protected routeFilter: FilterSpecification = true;
  protected activeTheme: MapThemeConfig = mapThemes[defaultMapDesign.theme];
  #design = defaultMapDesign;

  readonly #profileMarker?: Marker;
  #endpointLabels: Marker[] = [];
  readonly #elements: EndpointElements | null;

  protected constructor(container: HTMLElement, elements: EndpointElements | null, zoomPosition: 'top-left' | 'top-right', tooltip?: HTMLElement) {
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

    if (tooltip) this.#profileMarker = new Marker({ element: tooltip, anchor: 'bottom', offset: [0, -12] }).setLngLat(this.map.getCenter()).addTo(this.map);

    this.map.on('style.load', () => {
      this.map.addSource('routes', { type: 'geojson', data: this.routes });
      this.#applyTheme();
      this.map.addControl(new TerrainControl(), zoomPosition);
    });
  }

  setDesign(design: MapDesign): void {
    const theme = mapThemes[design.theme];
    const previous = this.#design;
    this.#design = design;
    if (this.activeTheme !== theme) {
      this.activeTheme = theme;
      if (this.map.getSource('routes')) this.#applyTheme();
    } else if (this.map.getLayer('routes')) {
      if (previous.hillshade !== design.hillshade) applyHillshade(this.map, theme, design.hillshade);
      if (previous.contours !== design.contours) applyContours(this.map, theme, design.contours);
      for (const id of ['routes', 'planned-routes']) {
        if (this.map.getLayer(id)) this.map.setPaintProperty(id, 'line-width', this.#routeWidth());
      }
    }
  }

  protected setEndpoints(route: MultiLineString | null): void {
    for (const label of this.#endpointLabels) label.remove();
    this.#endpointLabels = route && this.#elements ? addRouteEndpointLabels(this.map, route, this.#elements) : [];
  }

  setProfilePosition(position: LngLat): void {
    this.#profileMarker?.setLngLat(position);
  }

  destroy(): void {
    this.#profileMarker?.remove();
    this.setEndpoints(null);
    this.map.remove();
  }

  #applyTheme(): void {
    // Replacing the whole style would send every GPS point back to the worker.
    for (const id of this.map.getLayersOrder()) this.map.removeLayer(id);
    const theme = this.activeTheme;
    for (const layer of theme.layers) this.map.addLayer(layer);

    applyHillshade(this.map, theme, this.#design.hillshade);
    applyContours(this.map, theme, this.#design.contours);
    this.addRouteLayer('routes', theme.routeColorVariable, theme.routeHoverColorVariable, this.routeFilter);
    this.addOverlays();
  }

  protected addRouteLayer(id: string, colorVariable: string, hoverVariable: string, filter: FilterSpecification = true): void {
    const styles = getComputedStyle(this.map.getContainer());
    const color = styles.getPropertyValue(colorVariable).trim();
    const hoverColor = styles.getPropertyValue(hoverVariable).trim();
    this.map.addLayer({
      id,
      type: 'line',
      source: id,
      filter,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['case', isHovered, hoverColor, color],
        'line-width': this.#routeWidth(),
      },
    });
  }

  protected abstract addOverlays(): void;

  #routeWidth(): ExpressionSpecification {
    return ['case', isHovered, this.#design.routeWeight + 2, this.#design.routeWeight];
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
