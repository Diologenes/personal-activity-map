import { up } from 'up-fetch';
import { logger } from './logger';

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 520]);

export const fetchRequest = up(fetch, () => ({
  onRequest: ({ method, url }) => {
    logger.info(`[${method.toLocaleUpperCase()}] ${url}`);
  },
  onRetry: ({ attempt, request, response, error }) => {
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
