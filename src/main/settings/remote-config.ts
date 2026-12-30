import { app } from 'electron';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { z } from 'zod';
import { defaultRemoteConfig, RemoteConfigSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { fetchRequest } from '../utils/fetch-request';
import { logger } from '../utils/logger';

const configUrl = 'https://cappuccino-ape.github.io/waypoints/app-remote-config/config.json';

const EnvBoolean = z
  .stringbool({ truthy: ['true'], falsy: ['false'], case: 'sensitive' })
  .optional()
  .catch(undefined);
const LocalConfigSchema = z.object({
  APP_ENABLED: EnvBoolean,
  VALHALLA_ENABLED: EnvBoolean,
  VALHALLA_URL: RemoteConfigSchema.shape.valhallaUrl,
  VALHALLA_VALID_UNTIL: z.string().optional(),
  UPDATE_URL: z.string().optional(),
});

let config = defaultRemoteConfig;

async function applyLocalOverrides(remote: RemoteConfig): Promise<RemoteConfig> {
  if (app.isPackaged) return remote;

  let env: Record<string, string | undefined>;
  try {
    env = parseEnv(await readFile(join(app.getAppPath(), '.env'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') logger.warn('Could not read local .env file.', { error: String(error) });
    return remote;
  }

  const { APP_ENABLED, VALHALLA_ENABLED, VALHALLA_URL, VALHALLA_VALID_UNTIL, UPDATE_URL } = LocalConfigSchema.parse(env);
  // Enabling routing locally bypasses the remote expiry unless a local date is set.
  const expiry = VALHALLA_ENABLED ? undefined : remote.valhallaValidUntil;
  return RemoteConfigSchema.parse({
    enabled: APP_ENABLED ?? remote.enabled,
    valhallaEnabled: VALHALLA_ENABLED ?? remote.valhallaEnabled,
    valhallaUrl: VALHALLA_URL ?? remote.valhallaUrl,
    valhallaValidUntil: VALHALLA_VALID_UNTIL === undefined ? expiry : VALHALLA_VALID_UNTIL || undefined,
    updateUrl: UPDATE_URL === undefined ? remote.updateUrl : UPDATE_URL || undefined,
  });
}

export function getValhallaUrl() {
  const { enabled, valhallaEnabled, valhallaUrl, valhallaValidUntil } = config;
  if (!enabled || !valhallaEnabled || !valhallaUrl) return undefined;
  // A date grants access through the end of that UTC day. Invalid dates parse as null.
  if (valhallaValidUntil === null || (valhallaValidUntil !== undefined && new Date().toISOString().slice(0, 10) > valhallaValidUntil)) return undefined;
  return valhallaUrl;
}

export async function loadRemoteConfig(): Promise<RemoteConfig> {
  try {
    config = await fetchRequest(configUrl, {
      schema: RemoteConfigSchema,
      signal: AbortSignal.timeout(3000),
      retry: { attempts: 2, delay: 300 },
    });
  } catch (error) {
    logger.warn('Could not load remote configuration. Using defaults.', { error: String(error) });
    config = defaultRemoteConfig;
  }
  config = await applyLocalOverrides(config);
  return { ...config, valhallaEnabled: Boolean(getValhallaUrl()) };
}
