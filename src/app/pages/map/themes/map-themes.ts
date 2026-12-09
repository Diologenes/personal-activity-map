import type { StyleSpecification } from 'maplibre-gl';
import mapTilerBasicDefaultStyle from './map-style-default.json';
import mapTilerBasicDarkStyle from './map-style-dark.json';

export const mapThemes = {
  default: {
    label: 'Default',
    style: mapTilerBasicDefaultStyle as StyleSpecification,
    designAttribution: null,
    routeColorVariable: '--map-route-default',
  },
  dark: {
    label: 'Dark',
    style: mapTilerBasicDarkStyle as StyleSpecification,
    designAttribution: null,
    routeColorVariable: '--map-route-dark',
  },
} as const;

export type MapTheme = keyof typeof mapThemes;

export type MapDesign = { theme: MapTheme; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', routeWeight: 2 };
