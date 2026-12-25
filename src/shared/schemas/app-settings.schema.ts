import { z } from 'zod';

export const LanguageSchema = z.enum(['en', 'de', 'fr']);
export type Language = z.infer<typeof LanguageSchema>;

export const MapThemeSchema = z.enum(['default', 'dark']);
export type MapTheme = z.infer<typeof MapThemeSchema>;

export const AppThemeSchema = z.enum(['light', 'dark']);
export type AppTheme = z.infer<typeof AppThemeSchema>;

export const AppSettingsSchema = z.looseObject({
  language: LanguageSchema.catch('en'),
  showUniqueSections: z.boolean().default(false),
  appTheme: AppThemeSchema.default('dark'),
  mapTheme: MapThemeSchema.default('default'),
  garminApiKey: z.string().default(''),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;

export const RemoteConfigSchema = z.object({
  enabled: z.boolean(),
  // Invalid optional settings must not override an explicit enabled: false.
  valhallaEnabled: z.boolean().catch(false),
  updateUrl: z
    .url({ protocol: /^https$/ })
    .optional()
    .catch(undefined),
});

export type RemoteConfig = z.infer<typeof RemoteConfigSchema>;
export const defaultRemoteConfig: RemoteConfig = { enabled: true, valhallaEnabled: false };
