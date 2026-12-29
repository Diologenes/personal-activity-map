import { addProtocol, type Map as MapLibreMap } from 'maplibre-gl';
import mlcontour from 'maplibre-contour';
import type { MapThemeConfig } from '../themes/map-themes';
import { mapterhorn } from './mapterhorn';

const minZoom = 10;
const beforeLayer = 'waterway-tunnel';
let tileUrl: string | undefined;

// Protocols are global. Share one worker and tile cache across all map instances.
function contourTiles(): string {
  if (tileUrl) return tileUrl;
  const { url, encoding, maxzoom } = mapterhorn;
  const dem = new mlcontour.DemSource({ url, encoding, maxzoom, worker: true, sparse: true });
  addProtocol(dem.contourProtocolId, dem.contourProtocolV4);
  tileUrl = dem.contourProtocolUrl({
    // Zoom → minor and major intervals in metres.
    thresholds: { 10: [100, 500], 12: [50, 250], 14: [20, 100], 16: [10, 50] },
    // Sample 512 px DEM tiles one zoom lower to smooth lines and reduce tile requests.
    overzoom: 1,
    contourLayer: 'contours',
    elevationKey: 'ele',
    levelKey: 'level',
  });
  return tileUrl;
}

export function applyContours(map: MapLibreMap, theme: MapThemeConfig, enabled: boolean): void {
  if (!enabled) {
    for (const id of ['contour-labels', 'contour-lines']) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource('contours')) map.removeSource('contours');
    return;
  }

  if (!map.getSource('contours')) {
    map.addSource('contours', {
      type: 'vector',
      tiles: [contourTiles()],
      attribution: mapterhorn.attribution,
      minzoom: minZoom,
      maxzoom: mapterhorn.maxzoom,
    });
  }

  const styles = getComputedStyle(map.getContainer());
  const color = styles.getPropertyValue(theme.contourColorVariable).trim();
  const halo = styles.getPropertyValue(theme.contourHaloColorVariable).trim();
  const source = { source: 'contours', 'source-layer': 'contours', minzoom: minZoom };
  map.addLayer(
    {
      ...source,
      id: 'contour-lines',
      type: 'line',
      paint: {
        'line-color': color,
        'line-opacity': 0.5,
        'line-width': ['match', ['get', 'level'], 1, 1, 0.5],
      },
    },
    beforeLayer,
  );
  map.addLayer(
    {
      ...source,
      id: 'contour-labels',
      type: 'symbol',
      filter: ['==', ['get', 'level'], 1],
      layout: {
        'symbol-placement': 'line',
        'symbol-spacing': 180,
        'text-field': ['concat', ['to-string', ['get', 'ele']], ' m'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 11,
      },
      paint: { 'text-color': color, 'text-halo-color': halo, 'text-halo-width': 1 },
    },
    beforeLayer,
  );
}
