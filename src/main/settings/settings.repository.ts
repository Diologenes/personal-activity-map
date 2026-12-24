import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import writeFileAtomic from 'write-file-atomic';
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
    throw new Error('Settings file contains invalid JSON.');
  }
  return AppSettingsSchema.parse(settings);
};

export const updateSettings = async (changes: Partial<AppSettings>): Promise<void> => {
  const settings = { ...(await getSettings()), ...changes };
  const settingsFilePath = getSettingsFilePath();

  await mkdir(path.dirname(settingsFilePath), { recursive: true });
  await writeFileAtomic(settingsFilePath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
};
