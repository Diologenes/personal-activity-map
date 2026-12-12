import type { StyleSpecification } from 'maplibre-gl';
import mapTilerBasicDefaultStyle from './map-style-default.json';
import mapTilerBasicDarkStyle from './map-style-dark.json';

export const mapThemes = {
  default: {
    label: 'Default',
    style: mapTilerBasicDefaultStyle as StyleSpecification,
    designAttribution: null,
    routeColorVariable: '--map-route-default',
    routeHoverColorVariable: '--map-route-hover-default',
  },
  dark: {
    label: 'Dark',
    style: mapTilerBasicDarkStyle as StyleSpecification,
    designAttribution: null,
    routeColorVariable: '--map-route-dark',
    routeHoverColorVariable: '--map-route-hover-dark',
  },
} as const;

export type MapTheme = keyof typeof mapThemes;
export type MapThemeConfig = (typeof mapThemes)[MapTheme];

export type MapDesign = { theme: MapTheme; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', routeWeight: 2 };
