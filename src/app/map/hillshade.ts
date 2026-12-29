import type { Map as MapLibreMap } from 'maplibre-gl';
import type { Hillshade } from '../../shared/schemas/app-settings.schema';
import type { MapThemeConfig } from './themes/map-themes';
import { mapterhorn } from './mapterhorn';

export function applyHillshade(map: MapLibreMap, theme: MapThemeConfig, hillshade: Hillshade): void {
  if (map.getLayer('hillshade')) map.removeLayer('hillshade');
  if (!hillshade.enabled) {
    if (map.getSource('relief')) map.removeSource('relief');
    return;
  }
  const styles = getComputedStyle(map.getContainer());
  if (!map.getSource('relief')) {
    const { url, maxzoom, encoding, attribution } = mapterhorn;
    map.addSource('relief', { type: 'raster-dem', tiles: [url], tileSize: 512, maxzoom, encoding, attribution });
  }
  map.addLayer(
    {
      id: 'hillshade',
      type: 'hillshade',
      source: 'relief',
      paint: {
        'hillshade-shadow-color': styles.getPropertyValue(theme.hillshadeShadowColorVariable).trim(),
        'hillshade-highlight-color': styles.getPropertyValue(theme.hillshadeHighlightColorVariable).trim(),
        'hillshade-accent-color': styles.getPropertyValue(theme.hillshadeAccentColorVariable).trim(),
        'hillshade-exaggeration': hillshade.strength / 100,
        'hillshade-illumination-direction': 315,
      },
    },
    map.getLayer('contour-lines')?.id ?? theme.terrainBeforeLayer,
  );
}
