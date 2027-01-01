import { z } from 'zod';
import { defaultRemoteConfig, RemoteConfigSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { fetchRequest } from '../utils/fetch-request';
import { loadLocalEnv } from './local-env';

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
  const env = await loadLocalEnv();
  if (!env) return remote;

  const { APP_ENABLED, VALHALLA_DEMO_SERVER, UPDATE_URL } = LocalConfigSchema.parse(env);
  return RemoteConfigSchema.parse({
    ...remote,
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
