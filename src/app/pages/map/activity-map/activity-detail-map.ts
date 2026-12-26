import type { MultiLineString } from 'geojson';
import { Marker, type GeoJSONSource, type LngLat } from 'maplibre-gl';
import type { EndpointElements } from './route-endpoint-labels';
import { dialogUniqueRouteWeight } from '../themes/map-themes';
import { getRouteBounds, RouteMap } from './route-map';

export class ActivityDetailMap extends RouteMap {
  readonly #profileMarker: Marker;
  #uniqueSections: MultiLineString | null = null;

  constructor(container: HTMLElement, route: MultiLineString, tooltip: HTMLElement, elements: EndpointElements) {
    super(container, elements, 'top-left');
    this.routes = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: route }] };
    this.setEndpoints(route);
    const bounds = getRouteBounds(route);
    this.map.on('resize', () => this.fitRoutes(bounds, 40));
    this.map.resize();

    this.#profileMarker = new Marker({ element: tooltip, anchor: 'bottom', offset: [0, -12] }).setLngLat(this.map.getCenter()).addTo(this.map);
  }

  setUniqueSections(geometry: MultiLineString | null): void {
    this.#uniqueSections = geometry?.coordinates.length ? geometry : null;
    if (!this.map.getLayer('routes')) return;
    if (this.map.getLayer('unique-sections')) this.map.removeLayer('unique-sections');
    this.addOverlays();
  }

  protected override addOverlays(): void {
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
