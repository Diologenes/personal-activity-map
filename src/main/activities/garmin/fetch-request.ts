import { fetchRequest } from '../../utils/fetch-request';
import { logger } from '../../utils/logger';

const DEFAULT_RETRY_DELAY_MS = 2_500;

type GarminRequestOptions = Pick<RequestInit, 'method' | 'headers'> & {
  onRequest?: (request: Request) => Promise<void>;
};

export const fetchGarmin = (url: string | URL, options: GarminRequestOptions) =>
  fetchRequest(url, {
    ...options,
    reject: () => false,
    parseResponse: (response) => response,
    retry: {
      attempts: 20,
      delay: ({ response }) => {
        const retryAfter = response?.status === 429 ? response.headers.get('Retry-After') : null;
        if (!retryAfter) return DEFAULT_RETRY_DELAY_MS;

        logger.info(`Retry-After-Headers available. Retrying after "${retryAfter}"...`);
        const delay = Number(retryAfter) * 1_000;
        return Number.isFinite(delay) && delay >= 0 && delay <= 30_000 ? delay : DEFAULT_RETRY_DELAY_MS;
      },
    },
  });
