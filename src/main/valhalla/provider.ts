import type { RemoteConfig, RoutePreferences } from '../../shared/schemas/app-settings.schema';
import { decryptApiKey } from '../settings/api-key';
import { getSettings } from '../settings/settings.repository';

export type ValhallaProvider = {
  baseUrl: string;
  routePreferences: RoutePreferences;
  authenticated?: boolean;
  elevationUrl?: string;
  headers?: Record<string, string>;
};

export async function getValhallaProvider(config: RemoteConfig): Promise<ValhallaProvider | undefined> {
  if (!config.enabled) return;
  const settings = await getSettings();
  switch (settings.routingProvider) {
    case 'none':
      return;
    case 'demo':
      return config.valhallaDemoServer ? { routePreferences: settings.routePreferences, baseUrl: 'https://valhalla1.openstreetmap.de' } : undefined;
    case 'overpass': {
      const key = await decryptApiKey(settings.overpassApiKeyEncrypted);
      if (!key) return;
      const api = `https://api.overpass.ch/v1/${encodeURIComponent(key)}`;
      return { routePreferences: settings.routePreferences, baseUrl: `${api}/routing`, elevationUrl: `${api}/elevation/profile`, authenticated: true };
    }
    case 'transitland': {
      const key = await decryptApiKey(settings.transitlandApiKeyEncrypted);
      if (!key) return;
      return { routePreferences: settings.routePreferences, baseUrl: 'https://transit.land/api/v2/routing/valhalla', authenticated: true, headers: { apikey: key } };
    }
  }
}
