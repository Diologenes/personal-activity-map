import type { IControl, Map as MapLibreMap, RasterDEMSourceSpecification } from 'maplibre-gl';

// MapLibre recommends separate DEM sources for hillshade and 3D terrain.
export function demSource(): RasterDEMSourceSpecification {
  return {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    tileSize: 512,
    maxzoom: 17,
    encoding: 'terrarium',
    attribution: '<a href="https://mapterhorn.com/attribution/" target="_blank">Terrain sources (Mapterhorn)</a>',
  };
}

export class TerrainControl implements IControl {
  readonly #container = document.createElement('div');

  onAdd(map: MapLibreMap): HTMLElement {
    this.#container.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'font-semibold text-foreground';
    button.textContent = '3D';
    button.ariaPressed = 'false';
    button.onclick = () => {
      const enable = !map.getTerrain();
      if (enable) {
        map.addSource('terrain', demSource());
        map.setTerrain({ source: 'terrain', exaggeration: 1.2 });
      } else {
        map.setTerrain(null);
        map.removeSource('terrain');
      }
      button.ariaPressed = String(enable);
      button.textContent = enable ? '2D' : '3D';
      map.easeTo({ pitch: enable ? 60 : 0, duration: 600 });
    };
    this.#container.append(button);
    return this.#container;
  }

  onRemove(): void {
    this.#container.remove();
    this.#container.replaceChildren();
  }
}
