import { z } from 'zod';

export const AppSettingsSchema = z.looseObject({
  garminApiKey: z.string().default(''),
});

export type AppSettings = z.infer<typeof AppSettingsSchema>;
