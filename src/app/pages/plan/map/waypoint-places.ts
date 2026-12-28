import { distance } from '@turf/distance';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { Waypoint } from '../../../../shared/types/planning';

const MAX_PLACE_DISTANCE_KM = 3;

// Keep names with the waypoint so reversing a route or undoing an edit
// still works after the original tiles have left the viewport.
export class WaypointPlaces {
  readonly #names = new WeakMap<Waypoint, string>();
  #points: readonly Waypoint[] = [];

  constructor(private readonly map: MapLibreMap) {
    map.on('idle', () => this.#lookup());
  }

  track(points: readonly Waypoint[]) {
    if (points === this.#points) return;
    this.#points = points;
    this.#lookup();
  }

  remember(point: Waypoint, name: string) {
    this.#names.set(point, name);
  }

  nameOf(point: Waypoint) {
    return this.#names.get(point);
  }

  #lookup() {
    if (!this.#points.length || !this.map.getSource('openmaptiles')) return;
    const bounds = this.map.getBounds();
    const pending = this.#points.filter((point) => !this.#names.has(point) && bounds.contains([point.lon, point.lat]));
    if (!pending.length) return;

    const places = this.map.querySourceFeatures('openmaptiles', {
      sourceLayer: 'place',
      filter: ['in', 'class', 'city', 'town', 'village', 'hamlet'],
    });
    for (const point of pending) {
      let closest = MAX_PLACE_DISTANCE_KM;
      for (const { geometry, properties } of places) {
        if (geometry.type !== 'Point') continue;
        const name = properties['name'] || properties['name:latin'];
        if (typeof name !== 'string' || !name.trim()) continue;
        const km = distance([point.lon, point.lat], geometry.coordinates);
        if (km > closest) continue;
        closest = km;
        this.#names.set(point, name.trim());
      }
    }
  }
}
