import { app } from 'electron';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

async function readLocalEnv() {
  if (app.isPackaged) return undefined;

  try {
    return parseEnv(await readFile(join(app.getAppPath(), '.env'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('Could not read local .env file.', { error: String(error) });
    return undefined;
  }
}

let localEnv: ReturnType<typeof readLocalEnv>;

export function loadLocalEnv() {
  return (localEnv ??= readLocalEnv());
}
