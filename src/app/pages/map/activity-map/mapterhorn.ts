import type { RasterDEMSourceSpecification } from 'maplibre-gl';

export const mapterhorn = {
  url: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
  maxzoom: 17,
  encoding: 'terrarium',
  attribution: '<a href="https://mapterhorn.com/attribution/" target="_blank">Terrain sources (Mapterhorn)</a>',
} as const;

// MapLibre recommends separate DEM sources for hillshade and 3D terrain.
export function demSource(): RasterDEMSourceSpecification {
  const { url, maxzoom, encoding, attribution } = mapterhorn;
  return { type: 'raster-dem', tiles: [url], tileSize: 512, maxzoom, encoding, attribution };
}
