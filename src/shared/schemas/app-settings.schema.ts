import { z } from 'zod';
import { WaypointSchema } from './planning.schema';

export const LanguageSchema = z.enum(['en', 'de', 'fr']);
export type Language = z.infer<typeof LanguageSchema>;

export const MapThemeSchema = z.enum(['default', 'dark']);
export type MapTheme = z.infer<typeof MapThemeSchema>;

export const AppThemeSchema = z.enum(['light', 'dark']);
export type AppTheme = z.infer<typeof AppThemeSchema>;

export const DrivePreferencesSchema = z.object({
  avoidHighways: z.boolean().default(false),
  avoidFerries: z.boolean().default(false),
  avoidTolls: z.boolean().default(false),
});
export type DrivePreferences = z.infer<typeof DrivePreferencesSchema>;

export const HillshadeSchema = z.object({
  enabled: z.boolean().default(true),
  // Snap values saved by the former 1–100 slider to the nearest supported step.
  strength: z
    .number()
    .int()
    .min(1)
    .max(100)
    .transform((value) => Math.min(75, Math.max(15, Math.round(value / 15) * 15)))
    .default(30),
});
export type Hillshade = z.infer<typeof HillshadeSchema>;

export const AppSettingsSchema = z.looseObject({
  homePoint: WaypointSchema.nullable().catch(null),
  drivePreferences: DrivePreferencesSchema.prefault({}),
  language: LanguageSchema.catch('en'),
  showPlanActivities: z.boolean().default(true),
  showUniqueSections: z.boolean().default(false),
  appTheme: AppThemeSchema.default('dark'),
  contours: z.boolean().default(false),
  hillshade: HillshadeSchema.prefault({}),
  mapTheme: MapThemeSchema.default('default'),
  garminApiKey: z.string().default(''),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const RemoteConfigSchema = z.object({
  enabled: z.boolean(),
  valhallaEnabled: z.boolean().catch(true),
  updateUrl: z
    .url({ protocol: /^https$/ })
    .optional()
    .catch(undefined),
});

export type RemoteConfig = z.infer<typeof RemoteConfigSchema>;
export const defaultRemoteConfig: RemoteConfig = { enabled: true, valhallaEnabled: true };
