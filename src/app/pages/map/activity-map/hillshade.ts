import type { Map as MapLibreMap } from 'maplibre-gl';
import type { MapDesign, MapThemeConfig } from '../themes/map-themes';
import { demSource } from './mapterhorn';

export function applyHillshade(map: MapLibreMap, theme: MapThemeConfig, hillshade: MapDesign['hillshade']): void {
  if (map.getLayer('hillshade')) map.removeLayer('hillshade');
  if (!hillshade.enabled) {
    if (map.getSource('relief')) map.removeSource('relief');
    return;
  }
  const styles = getComputedStyle(map.getContainer());
  if (!map.getSource('relief')) map.addSource('relief', demSource());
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
    'waterway-tunnel',
  );
}
