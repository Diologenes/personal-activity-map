import { app } from 'electron';
import { up } from 'up-fetch';
import { logger } from './logger';

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 520]);

async function logHttpError(response: Response, request: Request) {
  if (response.ok) return;
  const body = await response
    .clone()
    .text()
    .catch(() => '[unreadable body]');
  logger.error(`[${request.method}] ${request.url} HTTP ${response.status} ${body || '[empty body]'}`);
}

export const fetchRequest = up(fetch, () => ({
  onRequest: async (request) => {
    const { method, url } = request;
    const body = !app.isPackaged && request.body ? await request.clone().text() : '';
    logger.info(`[${method}] ${url}${body ? ` ${body}` : ''}`);
  },
  onResponse: logHttpError,
  onRetry: async ({ attempt, request, response, error }) => {
    if (response && !error) await logHttpError(response, request);
    const reason = error instanceof Error ? error.message : `HTTP ${response?.status}`;
    logger.warn(`Retrying ${request.method} ${new URL(request.url).pathname} (retry ${attempt}): ${reason}`);
  },
  retry: {
    when: ({ request, response, error }) => {
      if (request.method !== 'GET' || request.signal.aborted) return false;
      return error instanceof TypeError || (response !== undefined && RETRYABLE_STATUSES.has(response.status));
    },
  },
}));
