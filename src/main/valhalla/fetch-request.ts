import { setTimeout as delay } from 'node:timers/promises';
import { app } from 'electron';
import { fetchRequest } from '../utils/fetch-request';
import type { ValhallaProvider } from './provider';

const DEFAULT_RETRY_DELAY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;

// Routing and elevation have independent quotas and Retry-After windows.
function createQueue(interval: number) {
  return { interval, nextRequest: 0, blockedUntil: 0, pending: Promise.resolve() };
}

const routing = createQueue(1_000);
const elevation = createQueue(2_000);

type Endpoint = 'route' | 'trace_attributes' | 'elevation/profile';
type FetchResult<T> = T | 'limited' | 'failed';

export function fetchValhalla<T>(provider: ValhallaProvider, endpoint: Endpoint, body: object, parse: (data: unknown) => T): Promise<FetchResult<T>> {
  const queue = endpoint === 'elevation/profile' ? elevation : routing;
  const result = queue.pending.then(() => request(provider, queue, endpoint, body, parse));

  // Keep the queue running even if a request fails.
  queue.pending = result.then(() => undefined).catch(() => undefined);

  return result;
}

async function request<T>(
  provider: ValhallaProvider,
  queue: ReturnType<typeof createQueue>,
  endpoint: Endpoint,
  body: object,
  parse: (data: unknown) => T,
): Promise<FetchResult<T>> {
  try {
    if (Date.now() < queue.blockedUntil) return 'limited';
    while (Date.now() < queue.nextRequest) await delay(queue.nextRequest - Date.now());
    queue.nextRequest = Date.now() + queue.interval;
    const url = endpoint === 'elevation/profile' ? provider.elevationUrl : `${provider.baseUrl}/${endpoint}`;
    if (!url) return 'failed';
    const response = await post(provider, url, body);
    if (response.status === 429) {
      queue.blockedUntil = Math.max(queue.nextRequest, retryTime(response.headers.get('Retry-After')));
      return 'limited';
    }
    if (!response.ok) return 'failed';
    return parse(await response.json());
  } catch {
    return 'failed';
  }
}

function retryTime(retry: string | null) {
  const until = retry && /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000 : Date.parse(retry ?? '');
  return Number.isFinite(until) ? until : Date.now() + DEFAULT_RETRY_DELAY_MS;
}

function post(provider: ValhallaProvider, url: string, body: object) {
  return fetchRequest(url, {
    redirect: provider.authenticated ? 'error' : 'follow',
    reject: () => false,
    parseResponse: (response) => response,
    method: 'POST',
    headers: {
      ...provider.headers,
      'Content-Type': 'application/json',
      'User-Agent': `Waypoints/${app.getVersion()} (https://github.com/cappuccino-ape/waypoints)`,
      'X-Client-Id': 'github.com/cappuccino-ape/waypoints',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}
