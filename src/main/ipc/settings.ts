import { ipcMain } from 'electron';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { AppSettingsSchema, type AppSettings } from '../../shared/schemas/app-settings.schema';
import { getLocalDataDirectory } from '../db/local-data-directory';

const getSettingsFilePath = () => path.join(getLocalDataDirectory(), 'settings.json');

export const getSettings = async (): Promise<AppSettings> => {
  try {
    const contents = await readFile(getSettingsFilePath(), 'utf8');
    const settings: unknown = JSON.parse(contents);
    return AppSettingsSchema.parse(settings);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return AppSettingsSchema.parse({});
    }

    throw error;
  }
};

export const registerSettingsIpc = () => {
  ipcMain.handle('settings:list', () => getSettings());
  ipcMain.handle('settings:has-garmin-api-key', async () => Boolean((await getSettings()).garminApiKey.trim()));

  ipcMain.handle('settings:save-garmin-api-key', async (_event, apiKey: unknown) => {
    const validation = z.string().min(20, { error: 'Key is too short' }).safeParse(apiKey);
    if (!validation.success) {
      return {
        ok: false,
        message: validation.error.issues[0]?.message ?? 'Invalid Garmin API key.',
      };
    }

    const settings = await getSettings();
    const settingsFilePath = getSettingsFilePath();

    settings.garminApiKey = validation.data;
    await mkdir(path.dirname(settingsFilePath), { recursive: true });
    await writeFile(settingsFilePath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
    return { ok: true };
  });
};
