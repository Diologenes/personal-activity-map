import { z } from 'zod';
import type { AppSettings, RemoteConfig, RoutingProvider, RoutingSettings } from '../../shared/schemas/app-settings.schema';
import { encryptApiKey } from './api-key';
import { getSettings, updateSettings } from './settings.repository';

const apiKeySchema = z.string().trim().min(1);

function routingSettings(settings: AppSettings): RoutingSettings {
  return {
    provider: settings.routingProvider,
    hasOverpassKey: Boolean(settings.overpassApiKeyEncrypted),
    hasTransitlandKey: Boolean(settings.transitlandApiKeyEncrypted),
  };
}

export async function resolveRoutingSettings(config: RemoteConfig, settings: AppSettings): Promise<RoutingSettings> {
  const routing = routingSettings(settings);
  if (routing.provider !== 'demo' || config.valhallaDemoServer) return routing;

  await updateSettings({ routingProvider: 'none' });
  return { ...routing, provider: 'none' };
}

export async function saveRoutingSettings(config: RemoteConfig, routingProvider: RoutingProvider, key: unknown): Promise<RoutingSettings> {
  if (routingProvider === 'demo' && !config.valhallaDemoServer) {
    throw new Error('Routing provider unavailable.');
  }

  const changes: Partial<AppSettings> = { routingProvider };
  if (key !== undefined && (routingProvider === 'overpass' || routingProvider === 'transitland')) {
    const field = routingProvider === 'overpass' ? 'overpassApiKeyEncrypted' : 'transitlandApiKeyEncrypted';
    changes[field] = await encryptApiKey(apiKeySchema.parse(key));
  }
  await updateSettings(changes);
  return routingSettings(await getSettings());
}
