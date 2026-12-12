import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AppSettingsSchema, type AppSettings } from '../../shared/schemas/app-settings.schema';
import { getLocalDataDirectory } from '../utils/paths';

const getSettingsFilePath = () => path.join(getLocalDataDirectory(), 'settings.json');

export const getSettings = async (): Promise<AppSettings> => {
  let contents: string;
  try {
    contents = await readFile(getSettingsFilePath(), 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return AppSettingsSchema.parse({});
    }

    throw error;
  }

  let settings: unknown;
  try {
    settings = JSON.parse(contents);
  } catch {
    // JSON parse errors can include the Garmin API key from the settings file.
    throw new Error('Settings file contains invalid JSON.');
  }
  return AppSettingsSchema.parse(settings);
};

export const saveGarminApiKey = async (apiKey: string): Promise<void> => {
  const settings = await getSettings();
  const settingsFilePath = getSettingsFilePath();

  settings.garminApiKey = apiKey;
  await mkdir(path.dirname(settingsFilePath), { recursive: true });
  await writeFile(settingsFilePath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
};
