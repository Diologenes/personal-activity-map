import { Marker } from 'maplibre-gl';
import type { Waypoint } from '../../../../shared/types/planning';
import { defaultMapDesign } from '../../../map/map-design';
import { RouteMap } from '../../../map/route-map';

export class HomeMap extends RouteMap {
  readonly #marker: Marker;
  constructor(container: HTMLElement, element: HTMLElement, select: (point: Waypoint) => void) {
    super(container, null, 'top-right');
    this.setDesign({ ...defaultMapDesign, routeWeight: 4, contours: false, hillshade: { ...defaultMapDesign.hillshade, enabled: false } });
    this.#marker = new Marker({ element });
    this.map.getCanvas().style.cursor = 'crosshair';
    this.map.doubleClickZoom.disable();
    this.map.on('click', (event) => {
      const { lat, lng } = event.lngLat.wrap();
      select({ lat, lon: lng });
    });
  }
  protected override addOverlays() {}
  show(point: Waypoint | null, focus: boolean) {
    this.#marker.remove();
    if (!point) return;
    const center: [number, number] = [point.lon, point.lat];
    this.#marker.setLngLat(center).addTo(this.map);
    if (focus) this.map.jumpTo({ center, zoom: 13 });
  }
}
