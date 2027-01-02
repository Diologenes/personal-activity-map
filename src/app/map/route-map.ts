import type { FeatureCollection, MultiLineString } from 'geojson';
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl, type ExpressionSpecification, type FilterSpecification, type LngLat } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { applyContours } from './contours';
import { applyHillshade } from './hillshade';
import { addRouteEndpointLabels, type EndpointElements } from './route-endpoint-labels';
import { defaultMapDesign, type MapDesign } from './map-design';
import { registerOutdoorIcons } from './themes/outdoor';
import { baseMapStyle, mapThemes, type MapThemeConfig } from './themes/map-themes';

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
      this.map.addSource('routes', { type: 'geojson', data: this.routes, promoteId: 'activityId' });
      this.#applyTheme();
    });
  }

  openGoogleMaps() {
    const { lat, lng } = this.map.getCenter().wrap();
    return window.desktopApi.openGoogleMaps({ lat, lon: lng }, Math.round(this.map.getZoom()) + 1);
  }

  protected get activeTheme(): MapThemeConfig {
    return mapThemes[this.#design.theme];
  }

  setDesign(design: MapDesign): void {
    const previous = this.#design;
    this.#design = design;
    if (previous.theme !== design.theme) {
      if (this.map.getSource('routes')) this.#applyTheme(mapThemes[previous.theme]);
      return;
    }
    if (!this.map.getLayer('routes')) return;

    if (previous.hillshade !== design.hillshade) applyHillshade(this.map, this.activeTheme, design.hillshade);
    if (previous.contours !== design.contours) applyContours(this.map, this.activeTheme, design.contours);
    if (previous.markers !== design.markers) this.#applyMarkers();
    if (previous.routeWeight === design.routeWeight) return;
    for (const id of ['routes', 'planned-routes']) {
      if (this.map.getLayer(id)) this.map.setPaintProperty(id, 'line-width', this.#routeWidth());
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

  #applyMarkers(): void {
    const { peaks, pois, parking } = this.#design.markers;
    const show = (id: string, visible: boolean) => this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    show('mountain_label', peaks);
    show('saddle_label', peaks);
    show('outdoor_poi', pois);
    show('poi_toilets', pois);
    show('railway_station_label', pois);
    show('poi_parking', parking);

    // The shared name layer can also contain parking lots.
    const labels = this.activeTheme.layers.find((layer) => layer.id === 'poi_label');
    if (labels?.type === 'symbol' && labels.filter) {
      show(labels.id, pois || parking);
      this.map.setFilter(labels.id, pois === parking ? labels.filter : (['all', labels.filter, [parking ? '==' : '!=', 'class', 'parking']] as FilterSpecification));
    }
  }

  #applyTheme(previous?: MapThemeConfig): void {
    // Replacing the whole style would send every GPS point back to the worker.
    for (const id of this.map.getLayersOrder()) this.map.removeLayer(id);
    const theme = this.activeTheme;
    for (const id of Object.keys(previous?.sources ?? {})) {
      if (!(id in theme.sources)) this.map.removeSource(id);
    }
    for (const [id, source] of Object.entries(theme.sources)) {
      if (!this.map.getSource(id)) this.map.addSource(id, source);
    }

    const styles = getComputedStyle(this.map.getContainer());
    registerOutdoorIcons(this.map, this.#design.theme, styles);
    for (const layer of theme.layers) this.map.addLayer(layer);

    applyHillshade(this.map, theme, this.#design.hillshade);
    this.#applyMarkers();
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
