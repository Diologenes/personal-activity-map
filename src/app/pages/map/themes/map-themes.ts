import { HillshadeSchema, type Hillshade, type MapTheme } from '../../../../shared/schemas/app-settings.schema';
import type { StyleSpecification } from 'maplibre-gl';
import defaultStyleJson from './map-style-default.json';
import darkStyleJson from './map-style-dark.json';

const defaultStyle = defaultStyleJson as StyleSpecification;
const darkStyle = darkStyleJson as StyleSpecification;

// Both themes use the same vector tiles and fonts. Only their layers change.
export const baseMapStyle: StyleSpecification = { ...defaultStyle, layers: [] };

function mapTheme(theme: MapTheme, style: StyleSpecification) {
  return {
    layers: style.layers,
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
};

export type { MapTheme };
export type MapThemeConfig = (typeof mapThemes)[MapTheme];

export type MapDesign = { theme: MapTheme; contours: boolean; hillshade: Hillshade; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', contours: false, hillshade: HillshadeSchema.parse({}), routeWeight: 2 };
export const dialogRouteWeight = 3;
export const dialogUniqueRouteWeight = 3;
