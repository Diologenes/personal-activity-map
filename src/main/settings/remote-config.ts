import { defaultRemoteConfig, RemoteConfigSchema, type RemoteConfig } from '../../shared/schemas/app-settings.schema';
import { fetchRequest } from '../utils/fetch-request';
import { logger } from '../utils/logger';

const configUrl = 'https://diologenes.github.io/personal-activity-map/app-remote-config/config.json';

export async function loadRemoteConfig(): Promise<RemoteConfig> {
  try {
    return await fetchRequest(configUrl, {
      schema: RemoteConfigSchema,
      signal: AbortSignal.timeout(3000),
      retry: { attempts: 2, delay: 300 },
    });
  } catch (error) {
    logger.warn('Could not load remote configuration. Using defaults.', { error: String(error) });
    return defaultRemoteConfig;
  }
}
