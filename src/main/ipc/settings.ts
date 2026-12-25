import { ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import { z } from 'zod';
import { AppThemeSchema, LanguageSchema, MapThemeSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { getSettings, updateSettings } from '../settings/settings.repository';
import { getLicensesPath, getLocalDataDirectory } from '../utils/paths';

export const registerSettingsIpc = (remoteConfig: RemoteConfig) => {
  ipcMain.handle('settings:list', async () => {
    const { appTheme, garminApiKey, language, mapTheme, showUniqueSections } = await getSettings();
    return { appTheme, hasGarminApiKey: Boolean(garminApiKey.trim()), language, mapTheme, showUniqueSections, remoteConfig };
  });

  ipcMain.handle('settings:save-unique-sections', (_event, enabled: unknown) => updateSettings({ showUniqueSections: z.boolean().parse(enabled) }));

  ipcMain.handle('settings:save-language', (_event, language: unknown) => updateSettings({ language: LanguageSchema.parse(language) }));

  ipcMain.handle('settings:save-app-theme', (_event, theme: unknown) => updateSettings({ appTheme: AppThemeSchema.parse(theme) }));

  ipcMain.handle('settings:save-map-theme', (_event, theme: unknown) => updateSettings({ mapTheme: MapThemeSchema.parse(theme) }));

  ipcMain.handle('settings:save-garmin-api-key', async (_event, apiKey: unknown) => {
    const validation = z.string().min(20, { error: 'Key is too short' }).safeParse(apiKey);
    if (!validation.success) {
      return {
        ok: false,
        message: validation.error.issues[0]?.message ?? 'Invalid Garmin API key.',
      };
    }

    await updateSettings({ garminApiKey: validation.data });
    return { ok: true };
  });

  ipcMain.handle('settings:open-licenses', async () => {
    const error = await shell.openPath(getLicensesPath());
    if (error) throw new Error(error);
  });

  ipcMain.handle('settings:open-local-data-directory', async () => {
    const directory = getLocalDataDirectory();
    await mkdir(directory, { recursive: true });

    const error = await shell.openPath(directory);
    if (error) throw new Error(error);
  });
};
