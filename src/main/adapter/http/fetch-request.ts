import { up } from 'up-fetch';

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 520]);

export const fetchRequest = up(fetch, () => ({
  reject: () => false,
  parseResponse: (response) => response,
  onRetry: ({ attempt, request, response, error }) => {
    const reason = error instanceof Error ? error.message : `HTTP ${response?.status}`;
    console.warn(`Retrying ${request.method} ${new URL(request.url).pathname} (retry ${attempt}): ${reason}`);
  },
  onResponse: (response, request) => {
    if (!response.ok) {
      console.error(`Request failed: ${request.method} ${new URL(request.url).pathname} (HTTP ${response.status})`);
    }
  },
  onError: (error, request) => {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Request failed: ${request.method} ${new URL(request.url).pathname}: ${reason}`);
  },
  retry: {
    attempts: 5,
    delay: 10_000,
    when: ({ request, response, error }) => {
      if (request.method !== 'GET' || request.signal.aborted) return false;
      return error instanceof TypeError || (response !== undefined && RETRYABLE_STATUSES.has(response.status));
    },
  },
}));
