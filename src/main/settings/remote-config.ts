import { defaultRemoteConfig, RemoteConfigSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { fetchRequest } from '../utils/fetch-request';
import { logger } from '../utils/logger';

const configUrl = 'https://cappuccino-ape.github.io/waypoints/app-remote-config/config.json';

let config = defaultRemoteConfig;

export function isValhallaEnabled() {
  const { enabled, valhallaEnabled, valhallaValidUntil } = config;
  // A date grants access through the end of that UTC day. Invalid dates parse as null.
  return enabled && valhallaEnabled && (valhallaValidUntil === undefined || (valhallaValidUntil !== null && new Date().toISOString().slice(0, 10) <= valhallaValidUntil));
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
  return { ...config, valhallaEnabled: isValhallaEnabled() };
}
