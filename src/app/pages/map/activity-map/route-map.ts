import type { FeatureCollection, MultiLineString } from 'geojson';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type ExpressionSpecification, type FilterSpecification, type LngLat } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { demSource, TerrainControl } from './terrain';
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
  #hillshade = defaultMapDesign.hillshade;
  #lineWidth = defaultMapDesign.routeWeight;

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
    const shadeChanged = this.#hillshade !== design.hillshade;
    this.#hillshade = design.hillshade;
    this.#lineWidth = design.routeWeight;
    if (this.activeTheme !== theme) {
      this.activeTheme = theme;
      if (this.map.getSource('routes')) this.#applyTheme();
    } else if (this.map.getLayer('routes')) {
      if (shadeChanged) this.#applyHillshade();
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

    this.#applyHillshade();
    this.addRouteLayer('routes', theme.routeColorVariable, theme.routeHoverColorVariable, this.routeFilter);
    this.addOverlays();
  }

  #applyHillshade(): void {
    if (this.map.getLayer('hillshade')) this.map.removeLayer('hillshade');
    if (!this.#hillshade.enabled) {
      if (this.map.getSource('relief')) this.map.removeSource('relief');
      return;
    }
    const styles = getComputedStyle(this.map.getContainer());
    if (!this.map.getSource('relief')) this.map.addSource('relief', demSource());
    this.map.addLayer(
      {
        id: 'hillshade',
        type: 'hillshade',
        source: 'relief',
        paint: {
          'hillshade-shadow-color': styles.getPropertyValue(this.activeTheme.hillshadeShadowColorVariable).trim(),
          'hillshade-highlight-color': styles.getPropertyValue(this.activeTheme.hillshadeHighlightColorVariable).trim(),
          'hillshade-accent-color': styles.getPropertyValue(this.activeTheme.hillshadeAccentColorVariable).trim(),
          'hillshade-exaggeration': this.#hillshade.strength / 100,
          'hillshade-illumination-direction': 315,
        },
      },
      'waterway-tunnel',
    );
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
