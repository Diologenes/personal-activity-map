import type { FeatureCollection, MultiLineString, Polygon } from 'geojson';
import { LngLatBounds, type GeoJSONSource, type LngLat, type Point } from 'maplibre-gl';
import type { CompletedActivityListItem } from '../../../../shared/types/completed-activity-list-item';
import type { PlannedActivityRoute } from '../../../../shared/types/planning';
import { completedActivityRoutes } from '../../../map/completed-activity-routes';
import type { EndpointElements } from '../../../map/route-endpoint-labels';
import { getRouteBounds, RouteMap } from '../../../map/route-map';
import { WaypointPopup } from '../../../map/waypoint-popup';
import { ExplorerOverlay } from './explorer-overlay';

type RouteHit = { source: string; id: string };

export class ActivityMap extends RouteMap {
  readonly #routeBounds = new Map<string, LngLatBounds>();
  readonly #explorer = new ExplorerOverlay(this.map);
  readonly #startPopup = new WaypointPopup();
  #planningEnabled = false;
  #plannedRoutes?: FeatureCollection<MultiLineString>;
  #hovered?: RouteHit;
  #hasSingleRoute = false;

  constructor(
    container: HTMLElement,
    elements: EndpointElements,
    onLoad: () => void,
    onRouteClick: (activityId: string) => void,
    onPlannedActivityClick: (id: string) => void,
    createStartPopup: (location: LngLat, popup: WaypointPopup) => HTMLElement | undefined,
  ) {
    super(container, elements, 'top-right');
    this.map.once('load', onLoad);
    this.map.on('mousemove', ({ point }) => this.#hoverRoute(this.#routeAt(point)));
    this.map.on('mouseout', () => this.#hoverRoute(undefined));
    this.map.on('click', ({ point, lngLat, originalEvent }) => {
      this.closeStartPopup();
      const route = this.#routeAt(point);
      if (route?.source === 'planned-routes') onPlannedActivityClick(route.id);
      else if (route) onRouteClick(route.id);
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
    this.#addPlannedLayer();
  }

  setPlannedRoutes(routes: readonly PlannedActivityRoute[], planningEnabled: boolean): void {
    this.#planningEnabled = planningEnabled;
    if (this.#hovered?.source === 'planned-routes') this.#hoverRoute(undefined);
    if (!routes.length) {
      this.#plannedRoutes = undefined;
      if (this.map.getLayer('planned-routes')) this.map.removeLayer('planned-routes');
      if (this.map.getSource('planned-routes')) this.map.removeSource('planned-routes');
      return;
    }
    this.#plannedRoutes = {
      type: 'FeatureCollection',
      features: routes.map(({ id, coordinates }) => ({
        type: 'Feature',
        properties: { activityId: id },
        geometry: { type: 'MultiLineString', coordinates },
      })),
    };
    if (!this.map.getLayer('routes')) return;
    const source = this.map.getSource<GeoJSONSource>('planned-routes');
    if (source) void source.setData(this.#plannedRoutes);
    else this.#addPlannedLayer();
  }

  #addPlannedLayer(): void {
    if (!this.#plannedRoutes) return;
    if (!this.map.getSource('planned-routes')) this.map.addSource('planned-routes', { type: 'geojson', data: this.#plannedRoutes, promoteId: 'activityId' });
    this.addRouteLayer('planned-routes', this.activeTheme.plannedRouteColorVariable, this.activeTheme.plannedRouteHoverColorVariable);
  }

  setRoutes(completedActivities: readonly CompletedActivityListItem[]): void {
    this.#routeBounds.clear();
    const routes = completedActivityRoutes(completedActivities);
    this.routes = routes;
    for (const { properties, geometry } of routes.features) {
      this.#routeBounds.set(properties.activityId, getRouteBounds(geometry));
    }
    void this.map.getSource<GeoJSONSource>('routes')?.setData(this.routes);
  }

  showRoutes(completedActivities: readonly CompletedActivityListItem[], controls: HTMLElement, routeDetails?: HTMLElement): void {
    this.#hoverRoute(undefined);
    this.#hasSingleRoute = completedActivities.length === 1;
    const ids = completedActivities.map(({ id }) => id);

    this.#filterRoutes(ids);
    this.setEndpoints(this.#hasSingleRoute ? completedActivities[0].simplifiedRoute : null);
    this.#fitVisibleRoutes(ids, controls, routeDetails);
  }

  #filterRoutes(ids: string[]): void {
    if (ids.length === 0) this.routeFilter = false;
    else if (ids.length === this.routes.features.length) this.routeFilter = true;
    else this.routeFilter = ['match', ['id'], ids, true, false];
    if (this.map.getLayer('routes')) this.map.setFilter('routes', this.routeFilter);
  }

  #fitVisibleRoutes(ids: readonly string[], controls: HTMLElement, routeDetails?: HTMLElement): void {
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

  #routeAt({ x, y }: Point): RouteHit | undefined {
    if (!this.map.getLayer('routes')) return;
    const [route] = this.map.queryRenderedFeatures(
      [
        [x - 5, y - 5],
        [x + 5, y + 5],
      ],
      { layers: this.#planningEnabled && this.#plannedRoutes ? ['planned-routes', 'routes'] : ['routes'] },
    );
    return typeof route?.id === 'string' ? { source: route.source, id: route.id } : undefined;
  }

  #hoverRoute(route: RouteHit | undefined): void {
    const previous = this.#hovered;
    if (previous?.id === route?.id && previous?.source === route?.source) return;
    if (previous && (!this.#hasSingleRoute || previous.source === 'planned-routes')) this.map.removeFeatureState(previous, 'hover');
    if (route && (!this.#hasSingleRoute || route.source === 'planned-routes')) this.map.setFeatureState(route, { hover: true });
    this.#hovered = route;
    this.map.getCanvas().style.cursor = route ? 'pointer' : '';
  }
}
