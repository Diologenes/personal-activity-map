import { up } from 'up-fetch';
import { logger } from '../../utils/logger';

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 520]);
const DEFAULT_RETRY_DELAY_MS = 2_500;

export const fetchRequest = up(fetch, () => ({
  reject: () => false,
  parseResponse: (response) => response,
  onRequest: ({ method, url }) => {
    logger.info(`[${method.toLocaleUpperCase()}] ${url}`);
  },
  onRetry: ({ attempt, request, response, error }) => {
    const reason = error instanceof Error ? error.message : `HTTP ${response?.status}`;
    logger.warn(`Retrying ${request.method} ${new URL(request.url).pathname} (retry ${attempt}): ${reason}`);
  },
  retry: {
    attempts: 20,
    delay: ({ response }) => {
      const retryAfter = response?.status === 429 ? response.headers.get('Retry-After') : null;
      if (!retryAfter) return DEFAULT_RETRY_DELAY_MS;

      logger.info(`Retry-After-Headers available. Retrying after "${retryAfter}"...`);
      const delay = Number(retryAfter) * 1_000;
      return Number.isFinite(delay) && delay >= 0 && delay <= 30_000 ? delay : DEFAULT_RETRY_DELAY_MS;
    },
    when: ({ request, response, error }) => {
      if (request.method !== 'GET' || request.signal.aborted) return false;
      return error instanceof TypeError || (response !== undefined && RETRYABLE_STATUSES.has(response.status));
    },
  },
}));
