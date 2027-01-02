import { z } from 'zod';
import { WaypointSchema } from './planning.schema';

export const LanguageSchema = z.enum(['en', 'de', 'fr']);
export type Language = z.infer<typeof LanguageSchema>;

export const MapThemeSchema = z.enum(['default', 'dark', 'satellite']);
export type MapTheme = z.infer<typeof MapThemeSchema>;

export const AppThemeSchema = z.enum(['light', 'dark']);
export type AppTheme = z.infer<typeof AppThemeSchema>;

export const RoutePreferencesSchema = z.object({
  avoidFerries: z.boolean().default(false),
  avoidSteps: z.boolean().default(false),
});
export type RoutePreferences = z.infer<typeof RoutePreferencesSchema>;

export const DrivePreferencesSchema = z.object({
  avoidHighways: z.boolean().default(false),
  avoidFerries: z.boolean().default(false),
  avoidTolls: z.boolean().default(false),
});
export type DrivePreferences = z.infer<typeof DrivePreferencesSchema>;

export const hillshadeStrength = { min: 20, max: 100, step: 20 } as const;

export const HillshadeSchema = z.object({
  enabled: z.boolean().default(true),
  // Snap values saved by the former 1–100 slider to the nearest supported step.
  strength: z
    .number()
    .int()
    .min(1)
    .max(100)
    .transform((value) => {
      const { min, max, step } = hillshadeStrength;
      return Math.min(max, Math.max(min, Math.round(value / step) * step));
    })
    .default(30),
});
export type Hillshade = z.infer<typeof HillshadeSchema>;

export const RoutingProviderSchema = z.enum(['none', 'demo', 'overpass', 'transitland']);
export type RoutingProvider = z.infer<typeof RoutingProviderSchema>;
export type RoutingSettings = { provider: RoutingProvider; hasOverpassKey: boolean; hasTransitlandKey: boolean };

export const MapMarkersSchema = z.object({
  peaks: z.boolean().default(true),
  pois: z.boolean().default(true),
  parking: z.boolean().default(true),
});
export type MapMarkers = z.infer<typeof MapMarkersSchema>;

export const AppSettingsSchema = z.looseObject({
  homePoint: WaypointSchema.nullable().catch(null),
  routePreferences: RoutePreferencesSchema.prefault({}),
  drivePreferences: DrivePreferencesSchema.prefault({}),
  language: LanguageSchema.catch('en'),
  showPlanActivities: z.boolean().default(true),
  showUniqueSections: z.boolean().default(false),
  appTheme: AppThemeSchema.default('dark'),
  mapMarkers: MapMarkersSchema.prefault({}),
  contours: z.boolean().default(false),
  hillshade: HillshadeSchema.prefault({}),
  mapTheme: MapThemeSchema.default('default'),
  routingProvider: RoutingProviderSchema.catch('none'),
  overpassApiKeyEncrypted: z.string().default(''),
  transitlandApiKeyEncrypted: z.string().default(''),
  garminApiKeyEncrypted: z.string().default(''),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const RemoteConfigSchema = z.object({
  enabled: z.boolean(),
  valhallaDemoServer: z.boolean().default(true).catch(false),
  releasesUrl: z
    .url({ protocol: /^https$/, hostname: /^api\.github\.com$/ })
    .optional()
    .catch(undefined),
  updateUrl: z
    .url({ protocol: /^https$/ })
    .optional()
    .catch(undefined),
});

export type RemoteConfig = z.infer<typeof RemoteConfigSchema>;
export const defaultRemoteConfig: RemoteConfig = { enabled: true, valhallaDemoServer: false };
