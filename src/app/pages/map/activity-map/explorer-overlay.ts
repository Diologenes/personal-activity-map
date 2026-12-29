import type { FeatureCollection, Polygon } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import type { MapThemeConfig } from '../../../map/themes/map-themes';

export class ExplorerOverlay {
  readonly #map: MapLibreMap;
  #tiles: FeatureCollection<Polygon> | null = null;

  constructor(map: MapLibreMap) {
    this.#map = map;
  }

  setTiles(tiles: FeatureCollection<Polygon> | null, theme: MapThemeConfig): void {
    this.#tiles = tiles;
    if (!this.#map.getLayer('routes')) return;
    if (!tiles) {
      if (this.#map.getLayer('visited')) this.#map.removeLayer('visited');
      if (this.#map.getSource('visited')) this.#map.removeSource('visited');
      return;
    }
    const source = this.#map.getSource<GeoJSONSource>('visited');
    if (source) void source.setData(tiles);
    else this.addLayer(theme);
  }

  addLayer(theme: MapThemeConfig): void {
    if (!this.#tiles) return;
    if (!this.#map.getSource('visited')) {
      this.#map.addSource('visited', { type: 'geojson', data: this.#tiles, tolerance: 0 });
    }
    const styles = getComputedStyle(this.#map.getContainer());
    const fillOpacity = Number(styles.getPropertyValue(theme.explorerTileOpacityVariable));
    const fillColor = styles.getPropertyValue(theme.explorerTileColorVariable).trim();
    this.#map.addLayer({ id: 'visited', source: 'visited', type: 'fill', paint: { 'fill-color': fillColor, 'fill-opacity': fillOpacity, 'fill-antialias': false } }, 'routes');
  }
}
