import { ipcMain, shell } from 'electron';
import { mkdir } from 'node:fs/promises';
import { z } from 'zod';
import { getSettings, saveGarminApiKey } from '../settings/settings.repository';
import { getLicensesPath, getLocalDataDirectory } from '../utils/paths';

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

    await saveGarminApiKey(validation.data);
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
