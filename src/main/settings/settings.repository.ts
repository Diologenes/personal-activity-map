import { mkdir, readFile, rm } from 'node:fs/promises';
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
  const parsed = AppSettingsSchema.parse(settings);
  // The loose schema preserves unknown fields, including the obsolete plaintext key.
  delete parsed['garminApiKey'];
  return parsed;
};

const writeSettings = async (changes: Partial<AppSettings>): Promise<void> => {
  const settings = { ...(await getSettings()), ...changes };
  const settingsFilePath = getSettingsFilePath();

  await mkdir(path.dirname(settingsFilePath), { recursive: true });
  await writeFileAtomic(settingsFilePath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8');
};

// Serialize the entire read-modify-write cycle so rapid toggles cannot overwrite newer settings.
let pending = Promise.resolve();
let resetting = false;

export async function deleteSettings() {
  resetting = true;
  try {
    await pending;
    await rm(getSettingsFilePath(), { force: true });
  } catch (error) {
    resetting = false;
    throw error;
  }
}

export function updateSettings(changes: Partial<AppSettings>): Promise<void> {
  if (resetting) return Promise.reject(new Error('Settings are being deleted.'));
  const write = pending.then(() => writeSettings(changes));
  pending = write.catch(() => undefined);
  return write;
}
