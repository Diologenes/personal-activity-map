import type { MapTheme } from '../../../shared/schemas/app-settings.schema';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import defaultStyleJson from './map-style-default.json';
import darkStyleJson from './map-style-dark.json';
import satelliteStyleJson from './map-style-satellite.json';

const defaultStyle = defaultStyleJson as StyleSpecification;
const darkStyle = darkStyleJson as StyleSpecification;
const satelliteStyle = satelliteStyleJson as StyleSpecification;

// All themes use the same vector tiles and fonts for labels.
export const baseMapStyle: StyleSpecification = { ...defaultStyle, layers: [] };

// MapLibre expects resolved colors in paint properties.
export function resolveLayerColors(layer: LayerSpecification, styles: CSSStyleDeclaration): LayerSpecification {
  if (!layer.paint) return layer;
  const paint: Record<string, unknown> = { ...layer.paint };
  for (const [key, value] of Object.entries(paint)) {
    if (typeof value === 'string' && value.startsWith('var(')) paint[key] = styles.getPropertyValue(value.slice(4, -1)).trim();
  }
  return { ...layer, paint };
}

function mapTheme(theme: MapTheme, style: StyleSpecification) {
  const { layers, sources } = style;
  return {
    layers,
    sources,
    terrainBeforeLayer: layers.find((layer) => layer.type === 'line' || layer.type === 'symbol')?.id,
    contourColorVariable: `--map-contour-${theme}`,
    contourHaloColorVariable: `--map-contour-halo-${theme}`,
    hillshadeShadowColorVariable: `--map-hillshade-shadow-${theme}`,
    hillshadeHighlightColorVariable: `--map-hillshade-highlight-${theme}`,
    hillshadeAccentColorVariable: `--map-hillshade-accent-${theme}`,
    routeColorVariable: `--map-route-${theme}`,
    plannedRouteColorVariable: `--map-planned-route-${theme}`,
    plannedRouteHoverColorVariable: `--map-planned-route-hover-${theme}`,
    pastActivityColorVariable: `--map-past-activity-${theme}`,
    routeHoverColorVariable: `--map-route-hover-${theme}`,
    routeUniqueColorVariable: `--map-route-unique-${theme}`,
    explorerTileColorVariable: `--map-explorer-tile-fill-${theme}`,
    explorerTileOpacityVariable: `--map-explorer-tile-fill-opacity-${theme}`,
    radiusFillVariable: `--map-radius-fill-${theme}`,
    radiusFillOpacityVariable: `--map-radius-fill-opacity-${theme}`,
    radiusOutlineVariable: `--map-radius-outline-${theme}`,
    radiusOutlineOpacityVariable: `--map-radius-outline-opacity-${theme}`,
    radiusOutlineWidthVariable: `--map-radius-outline-width-${theme}`,
  } as const;
}

export const mapThemes = {
  default: mapTheme('default', defaultStyle),
  dark: mapTheme('dark', darkStyle),
  satellite: mapTheme('satellite', satelliteStyle),
};

export type MapThemeConfig = (typeof mapThemes)[MapTheme];
