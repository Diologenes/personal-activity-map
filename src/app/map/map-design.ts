import { MapMarkersSchema, type MapMarkers, HillshadeSchema, type Hillshade, type MapTheme } from '../../shared/schemas/app-settings.schema';

export type MapDesign = { theme: MapTheme; markers: MapMarkers; contours: boolean; hillshade: Hillshade; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', markers: MapMarkersSchema.parse({}), contours: false, hillshade: HillshadeSchema.parse({}), routeWeight: 2 };
