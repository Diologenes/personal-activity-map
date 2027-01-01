import { app } from 'electron';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseEnv } from 'node:util';
import { z } from 'zod';
import { defaultRemoteConfig, RemoteConfigSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { fetchRequest } from '../utils/fetch-request';

const configUrl = 'https://cappuccino-ape.github.io/waypoints-website/app-remote-config/config.json';

const EnvBoolean = z
  .stringbool({ truthy: ['true'], falsy: ['false'], case: 'sensitive' })
  .optional()
  .catch(undefined);
const LocalConfigSchema = z.object({
  APP_ENABLED: EnvBoolean,
  VALHALLA_DEMO_SERVER: EnvBoolean,
  UPDATE_URL: z.string().optional(),
});

async function applyLocalOverrides(remote: RemoteConfig): Promise<RemoteConfig> {
  if (app.isPackaged) return remote;

  let env: Record<string, string | undefined>;
  try {
    env = parseEnv(await readFile(join(app.getAppPath(), '.env'), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('Could not read local .env file.', { error: String(error) });
    return remote;
  }

  const { APP_ENABLED, VALHALLA_DEMO_SERVER, UPDATE_URL } = LocalConfigSchema.parse(env);
  return RemoteConfigSchema.parse({
    enabled: APP_ENABLED ?? remote.enabled,
    valhallaDemoServer: VALHALLA_DEMO_SERVER ?? remote.valhallaDemoServer,
    updateUrl: UPDATE_URL === undefined ? remote.updateUrl : UPDATE_URL || undefined,
  });
}

export async function loadRemoteConfig(): Promise<RemoteConfig> {
  let config: RemoteConfig;
  try {
    config = await fetchRequest(configUrl, {
      schema: RemoteConfigSchema,
      signal: AbortSignal.timeout(3000),
      retry: { attempts: 2, delay: 300 },
    });
  } catch (error) {
    console.warn('Could not load remote configuration. Using defaults.', { error: String(error) });
    config = defaultRemoteConfig;
  }
  return applyLocalOverrides(config);
}
