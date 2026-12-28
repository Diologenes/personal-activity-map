import type { FeatureCollection, Polygon } from 'geojson';
import { LngLatBounds, type Popup, type GeoJSONSource, type LngLat, type Point } from 'maplibre-gl';
import type { ActivityListItem } from '../../../../shared/types/activity-list-item';
import { activityRoutes } from './activity-routes';
import { ExplorerOverlay } from './explorer-overlay';
import type { EndpointElements } from './route-endpoint-labels';
import { getRouteBounds, RouteMap } from './route-map';
import { WaypointPopup } from './waypoint-popup';

export class ActivityMap extends RouteMap {
  readonly #routeBounds = new Map<number, LngLatBounds>();
  readonly #explorer = new ExplorerOverlay(this.map);
  readonly #startPopup = new WaypointPopup();
  #hoveredId?: number;
  #hasSingleRoute = false;

  constructor(
    container: HTMLElement,
    elements: EndpointElements,
    onLoad: () => void,
    onRouteClick: (activityId: number) => void,
    createStartPopup: (location: LngLat, popup: Popup) => HTMLElement | undefined,
  ) {
    super(container, elements, 'top-right');
    this.map.once('load', onLoad);
    this.map.on('mousemove', ({ point }) => this.#hoverRoute(this.#routeAt(point)));
    this.map.on('mouseout', () => this.#hoverRoute(undefined));
    this.map.on('click', ({ point, lngLat, originalEvent }) => {
      this.closeStartPopup();
      const id = this.#routeAt(point);
      if (id !== undefined) onRouteClick(id);
      else if (originalEvent.detail <= 1) {
        const content = createStartPopup(lngLat.wrap(), this.#startPopup);
        if (content) this.#startPopup.showPreview(this.map, lngLat, content);
      }
    });
  }

  closeStartPopup(): void {
    this.#startPopup.remove();
  }

  override destroy(): void {
    this.closeStartPopup();
    super.destroy();
  }

  setTiles(tiles: FeatureCollection<Polygon> | null): void {
    this.#explorer.setTiles(tiles, this.activeTheme);
  }

  protected override addOverlays(): void {
    this.#explorer.addLayer(this.activeTheme);
  }

  setRoutes(activities: readonly ActivityListItem[]): void {
    this.#routeBounds.clear();
    const routes = activityRoutes(activities);
    this.routes = routes;
    for (const { id, geometry } of routes.features) {
      this.#routeBounds.set(id, getRouteBounds(geometry));
    }
    void this.map.getSource<GeoJSONSource>('routes')?.setData(this.routes);
  }

  showRoutes(activities: readonly ActivityListItem[], controls: HTMLElement, routeDetails?: HTMLElement): void {
    this.#hoverRoute(undefined);
    this.#hasSingleRoute = activities.length === 1;
    const ids = activities.map(({ id }) => id);

    this.#filterRoutes(ids);
    this.setEndpoints(this.#hasSingleRoute ? activities[0].simplifiedRoute : null);
    this.#fitVisibleRoutes(ids, controls, routeDetails);
  }

  #filterRoutes(ids: number[]): void {
    if (ids.length === 0) this.routeFilter = false;
    else if (ids.length === this.routes.features.length) this.routeFilter = true;
    else this.routeFilter = ['match', ['id'], ids, true, false];
    if (this.map.getLayer('routes')) this.map.setFilter('routes', this.routeFilter);
  }

  #fitVisibleRoutes(ids: readonly number[], controls: HTMLElement, routeDetails?: HTMLElement): void {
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
