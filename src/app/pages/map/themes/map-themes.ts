import type { MapTheme } from '../../../../shared/schemas/app-settings.schema';
import type { StyleSpecification } from 'maplibre-gl';
import defaultStyleJson from './map-style-default.json';
import darkStyleJson from './map-style-dark.json';

const defaultStyle = defaultStyleJson as StyleSpecification;
const darkStyle = darkStyleJson as StyleSpecification;

// Both themes use the same vector tiles and fonts. Only their layers change.
export const baseMapStyle: StyleSpecification = { ...defaultStyle, layers: [] };

export const mapThemes = {
  default: {
    layers: defaultStyle.layers,
    routeColorVariable: '--map-route-default',
    pastActivityColorVariable: '--map-past-activity-default',
    routeHoverColorVariable: '--map-route-hover-default',
    routeUniqueColorVariable: '--map-route-unique-default',
    explorerTileColorVariable: '--map-explorer-tile-fill-default',
    explorerTileOpacityVariable: '--map-explorer-tile-fill-opacity-default',
    radiusFillVariable: '--map-radius-fill-default',
    radiusFillOpacityVariable: '--map-radius-fill-opacity-default',
    radiusOutlineVariable: '--map-radius-outline-default',
    radiusOutlineOpacityVariable: '--map-radius-outline-opacity-default',
    radiusOutlineWidthVariable: '--map-radius-outline-width-default',
  },
  dark: {
    layers: darkStyle.layers,
    routeColorVariable: '--map-route-dark',
    pastActivityColorVariable: '--map-past-activity-dark',
    routeHoverColorVariable: '--map-route-hover-dark',
    routeUniqueColorVariable: '--map-route-unique-dark',
    explorerTileColorVariable: '--map-explorer-tile-fill-dark',
    explorerTileOpacityVariable: '--map-explorer-tile-fill-opacity-dark',
    radiusFillVariable: '--map-radius-fill-dark',
    radiusFillOpacityVariable: '--map-radius-fill-opacity-dark',
    radiusOutlineVariable: '--map-radius-outline-dark',
    radiusOutlineOpacityVariable: '--map-radius-outline-opacity-dark',
    radiusOutlineWidthVariable: '--map-radius-outline-width-dark',
  },
} as const satisfies Record<MapTheme, unknown>;

export type { MapTheme };
export type MapThemeConfig = (typeof mapThemes)[MapTheme];

export type MapDesign = { theme: MapTheme; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', routeWeight: 2 };
export const dialogRouteWeight = 3;
export const dialogUniqueRouteWeight = 3;
