import { z } from 'zod';

export const MapThemeSchema = z.enum(['default', 'dark']);
export type MapTheme = z.infer<typeof MapThemeSchema>;

export const AppSettingsSchema = z.looseObject({
  mapTheme: MapThemeSchema.default('default'),
  garminApiKey: z.string().default(''),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;
