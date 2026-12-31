import { Marker, type GeoJSONSource, type LngLat } from 'maplibre-gl';
import type { CompletedActivityListItem } from '../../../../shared/types/completed-activity-list-item';
import type { PlannedActivityPlan, Drive, Segment, Waypoint } from '../../../../shared/types/planning';
import { completedActivityRoutes } from '../../../map/completed-activity-routes';
import { getRouteBounds, RouteMap } from '../../../map/route-map';
import { WaypointPopup } from '../../../map/waypoint-popup';
import type { PlanInteractions } from './plan-interactions';
import { nearestEdge } from './segment-split';
import { WaypointPlaces } from './waypoint-places';
import { canMove, waypointRadius } from './waypoint-radius';

export class PlanMap extends RouteMap {
  readonly places = new WaypointPlaces(this.map);
  #completedActivities = completedActivityRoutes([]);
  #showActivities = true;
  #drive: Drive | null = null;
  #locked = false;
  #routeHidden = false;
  #segments: readonly Segment[] = [];
  readonly #popup = new WaypointPopup();
  readonly #markers: Marker[] = [];

  constructor(
    container: HTMLElement,
    tooltip: HTMLElement,
    private readonly interactions: PlanInteractions,
    home?: { point: Waypoint; element: HTMLElement },
  ) {
    super(container, null, 'top-right', tooltip);
    if (home) {
      new Marker({ element: home.element }).setLngLat([home.point.lon, home.point.lat]).addTo(this.map);
    }
    this.map.doubleClickZoom.disable();
    this.map.on('click', ({ lngLat, originalEvent, point }) => {
      if (this.#routeHidden || this.#locked || originalEvent.detail > 1) return;
      if (this.#popup.isOpen()) this.#popup.remove();
      const { lng, lat } = lngLat.wrap();
      const location = { lon: lng, lat };
      if (!this.#segments.length) {
        void interactions.append(location);
        return;
      }
      const hit = nearestEdge(point, this.#segments, ([lon, lat]) => this.map.project([lon + 360 * Math.round((lngLat.lng - lon) / 360), lat]));
      const content = interactions.onChoice(location, hit?.index ?? this.#segments.length - 1, this.#popup, hit && hit.gap < 8 ? hit : undefined);
      if (!content) return;
      this.#popup.showPreview(this.map, lngLat, content);
    });
  }

  focusStart(center: LngLat, sidebarWidth: number) {
    this.map.easeTo({ center, zoom: 14, offset: [sidebarWidth / 2, 0], animate: false });
  }

  fitPlan(plan: PlannedActivityPlan, sidebarWidth: number) {
    if (plan.locationName) this.places.remember(plan.points[0], plan.locationName);
    const bounds = getRouteBounds({ type: 'MultiLineString', coordinates: plan.segments.map((segment) => segment.geometry.coordinates) });
    for (const point of plan.points) bounds.extend([point.lon, point.lat]);
    this.fitRoutes(bounds, 40, sidebarWidth);
  }

  #showActions(marker: Marker, index: number) {
    this.#popup.remove();
    const content = this.interactions.onSelect(index, this.#popup);
    this.#popup.show(this.map, marker.getLngLat(), content);
  }

  #showRadius(area?: ReturnType<typeof waypointRadius>) {
    void this.map.getSource<GeoJSONSource>('waypoint-radius')?.setData(area ?? { type: 'FeatureCollection', features: [] });
  }

  #driveData(): GeoJSON.FeatureCollection<GeoJSON.LineString> {
    return {
      type: 'FeatureCollection',
      features: this.#drive ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: this.#drive.coordinates } }] : [],
    };
  }

  setDrive(drive: Drive | null) {
    this.#drive = drive;
    void this.map.getSource<GeoJSONSource>('drive')?.setData(this.#driveData());
  }

  setCompletedActivities(completedActivities: readonly CompletedActivityListItem[]): void {
    this.#completedActivities = completedActivityRoutes(completedActivities);
    void this.map.getSource<GeoJSONSource>('past-activities')?.setData(this.#completedActivities);
  }

  setActivitiesVisible(visible: boolean): void {
    this.#showActivities = visible;
    if (this.map.getLayer('past-activities')) this.map.setLayoutProperty('past-activities', 'visibility', visible ? 'visible' : 'none');
  }

  protected override addOverlays(): void {
    if (!this.map.getSource('drive')) this.map.addSource('drive', { type: 'geojson', data: this.#driveData() });
    this.map.addLayer({ id: 'drive', type: 'line', source: 'drive', paint: { 'line-color': '#3182ce', 'line-width': 4, 'line-dasharray': [2, 1.5] } }, 'routes');
    if (this.#routeHidden) this.#updateRouteVisibility();
    const source = 'waypoint-radius';
    if (!this.map.getSource(source)) {
      this.map.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    }
    const styles = getComputedStyle(this.map.getContainer());
    const theme = this.activeTheme;
    if (!this.map.getSource('past-activities')) {
      this.map.addSource('past-activities', { type: 'geojson', data: this.#completedActivities });
    }
    this.map.addLayer(
      {
        id: 'past-activities',
        type: 'line',
        source: 'past-activities',
        layout: { visibility: this.#showActivities ? 'visible' : 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': styles.getPropertyValue(theme.pastActivityColorVariable).trim(), 'line-width': 2, 'line-opacity': 1 },
      },
      'drive',
    );
    this.map.addLayer(
      {
        id: 'radius-fill',
        type: 'fill',
        source,
        paint: {
          'fill-color': styles.getPropertyValue(theme.radiusFillVariable).trim(),
          'fill-opacity': Number(styles.getPropertyValue(theme.radiusFillOpacityVariable)),
        },
      },
      'routes',
    );
    this.map.addLayer(
      {
        id: 'radius-outline',
        type: 'line',
        source,
        paint: {
          'line-color': styles.getPropertyValue(theme.radiusOutlineVariable).trim(),
          'line-opacity': Number(styles.getPropertyValue(theme.radiusOutlineOpacityVariable)),
          'line-width': Number(styles.getPropertyValue(theme.radiusOutlineWidthVariable)),
          'line-dasharray': [4, 3],
        },
      },
      'routes',
    );
  }

  #updateRouteVisibility(): void {
    for (const layer of ['routes', 'drive']) {
      if (this.map.getLayer(layer)) this.map.setLayoutProperty(layer, 'visibility', this.#routeHidden ? 'none' : 'visible');
    }
  }

  setRouteHidden(hidden: boolean): void {
    this.#routeHidden = hidden;
    if (hidden) this.#popup.remove();
    this.#updateRouteVisibility();
    for (const marker of this.#markers) marker.getElement().style.display = hidden ? 'none' : '';
  }

  override destroy(): void {
    this.#popup.remove();
    for (const marker of this.#markers) marker.remove();
    this.#markers.length = 0;
    super.destroy();
  }

  setLocked(locked: boolean) {
    this.#locked = locked;
    if (locked) this.#popup.remove();
    this.map.getCanvas().style.cursor = locked ? '' : 'crosshair';
    for (const marker of this.#markers) marker.setDraggable(!locked);
  }

  draw(points: Waypoint[], segments: Segment[], labels: HTMLButtonElement[]): void {
    this.#popup.remove();
    while (this.#markers.length > points.length) this.#markers.pop()?.remove();
    for (const point of points.slice(this.#markers.length)) {
      const index = this.#markers.length;
      const label = labels[index];
      label.style.display = this.#routeHidden ? 'none' : '';
      const marker = new Marker({ element: label, draggable: !this.#locked }).setLngLat([point.lon, point.lat]).addTo(this.map);
      this.#bindMarker(marker, label, index);
      this.#markers.push(marker);
    }
    for (const [index, marker] of this.#markers.entries()) {
      const { lon, lat } = points[index];
      marker.setLngLat([lon, lat]);
    }
    this.places.track(points);
    this.#segments = segments;
    this.routes.features = segments.map(({ geometry }, id) => ({
      type: 'Feature',
      id,
      properties: {},
      geometry: { type: 'MultiLineString', coordinates: [geometry.coordinates] },
    }));
    void this.map.getSource<GeoJSONSource>('routes')?.setData(this.routes);
  }

  #bindMarker(marker: Marker, label: HTMLButtonElement, index: number) {
    let dragged = false;
    label.addEventListener('pointerdown', () => {
      dragged = false;
    });
    label.addEventListener('click', (event) => {
      event.stopPropagation();
      if (marker.isDraggable() && (!dragged || event.detail === 0)) this.#showActions(marker, index);
    });
    const neighbors = () => {
      const count = this.#markers.length;
      const closed = this.#segments.length === count;
      return [index - 1, index + 1]
        .map((i) => this.#markers[closed ? (i + count) % count : i])
        .filter(Boolean)
        .map((m) => m.getLngLat());
    };
    marker.on('dragstart', () => {
      dragged = true;
      this.#popup.remove();
      const [first, second] = neighbors();
      if (first) this.#showRadius(waypointRadius(first, second));
    });
    marker.on('drag', () => {
      label.classList.toggle('outside-move-area', !canMove(marker.getLngLat(), neighbors()));
    });
    marker.on('dragend', () => {
      this.#showRadius();
      label.classList.remove('outside-move-area');
      const { lng, lat } = marker.getLngLat().wrap();
      // Restore the committed position even when validation or routing fails.
      void this.interactions.move({ lon: lng, lat }, index).then((saved) => {
        if (saved && this.#markers[index] === marker) marker.setLngLat([saved.lon, saved.lat]);
      });
    });
  }
}
