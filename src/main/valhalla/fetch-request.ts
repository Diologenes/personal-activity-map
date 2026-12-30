import { setTimeout as delay } from 'node:timers/promises';
import { app } from 'electron';
import { getValhallaUrl } from '../settings/remote-config';
import { fetchRequest } from '../utils/fetch-request';

const REQUEST_INTERVAL_MS = 1_000;
const DEFAULT_RETRY_DELAY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

let nextRequest = 0;
let blockedUntil = 0;
// Serialize car and adventure requests against the same rate limit.
let pending = Promise.resolve();

type Endpoint = 'route' | 'trace_attributes';
type FetchResult<T> = T | 'limited' | 'failed';

export function fetchValhalla<T>(endpoint: Endpoint, body: object, parse: (data: unknown) => T): Promise<FetchResult<T>> {
  const result = pending.then(() => request(endpoint, body, parse));

  // Keep the queue running even if a request fails.
  pending = result.then(() => undefined).catch(() => undefined);

  return result;
}

async function request<T>(endpoint: Endpoint, body: object, parse: (data: unknown) => T): Promise<FetchResult<T>> {
  try {
    if (Date.now() < blockedUntil) return 'limited';
    while (Date.now() < nextRequest) await delay(nextRequest - Date.now());
    const baseUrl = getValhallaUrl();
    if (!baseUrl) return 'failed';
    nextRequest = Date.now() + REQUEST_INTERVAL_MS;
    const response = await fetchRequest(`${baseUrl}/${endpoint}`, {
      method: 'POST',
      // Inspect Retry-After even when the error body isn't JSON.
      reject: () => false,
      parseResponse: (response) => response,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': `Waypoints/${app.getVersion()} (https://github.com/cappuccino-ape/waypoints)`,
        'X-Client-Id': 'github.com/cappuccino-ape/waypoints',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 429) {
      const retry = response.headers.get('Retry-After');
      const until = retry && /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry ?? '');
      blockedUntil = Math.max(nextRequest, Number.isFinite(until) ? until : Date.now() + DEFAULT_RETRY_DELAY_MS);
      return 'limited';
    }
    if (!response.ok) return 'failed';
    return parse(await response.json());
  } catch {
    return 'failed';
  }
}
