import type { MultiLineString } from 'geojson';
import { type GeoJSONSource } from 'maplibre-gl';
import type { EndpointElements } from '../../../map/route-endpoint-labels';
import { getRouteBounds, RouteMap } from '../../../map/route-map';

export const dialogRouteWeight = 3;
const dialogUniqueRouteWeight = 3;

export class ActivityDetailMap extends RouteMap {
  #uniqueSections: MultiLineString | null = null;

  constructor(container: HTMLElement, route: MultiLineString, tooltip: HTMLElement, elements: EndpointElements) {
    super(container, elements, 'top-left', tooltip);
    this.routes = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: route }] };
    this.setEndpoints(route);
    const bounds = getRouteBounds(route);
    this.map.on('resize', () => this.fitRoutes(bounds, 40));
    this.map.resize();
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
}
