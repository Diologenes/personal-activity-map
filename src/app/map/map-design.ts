import { HillshadeSchema, type Hillshade, type MapTheme } from '../../shared/schemas/app-settings.schema';

export type MapDesign = { theme: MapTheme; contours: boolean; hillshade: Hillshade; routeWeight: number };

export const defaultMapDesign: MapDesign = { theme: 'default', contours: false, hillshade: HillshadeSchema.parse({}), routeWeight: 2 };
