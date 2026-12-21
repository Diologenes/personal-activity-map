import type { StyleSpecification } from 'maplibre-gl';
import defaultStyleJson from './map-style-default.json';
import darkStyleJson from './map-style-dark.json';

const defaultStyle = defaultStyleJson as StyleSpecification;
const darkStyle = darkStyleJson as StyleSpecification;

// Both themes use the same vector tiles and fonts. Only their layers change.
export const baseMapStyle: StyleSpecification = { ...defaultStyle, layers: [] };

export const mapThemes = {
  default: {
    label: 'Default',
    layers: defaultStyle.layers,
    routeColorVariable: '--map-route-default',
    routeHoverColorVariable: '--map-route-hover-default',
  },
  dark: {
    label: 'Dark',
    layers: darkStyle.layers,
    routeColorVariable: '--map-route-dark',
    routeHoverColorVariable: '--map-route-hover-dark',
  },
} as const;

export type MapTheme = keyof typeof mapThemes;
export type MapThemeConfig = (typeof mapThemes)[MapTheme];

export type MapDesign = { theme: MapTheme; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', routeWeight: 2 };
export const dialogRouteWeight = 3;
