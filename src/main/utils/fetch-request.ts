import { up } from 'up-fetch';

const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504, 520]);

function redact(request: Request, message: string) {
  const secrets = [request.headers.get('apikey'), request.headers.get('authorization')?.split(' ')[1]];
  for (const secret of secrets) {
    if (secret) message = message.replaceAll(secret, '***');
  }
  return message;
}

async function logResponse(response: Response, request: Request) {
  const status = `[${request.method}] ${request.url} HTTP ${response.status}`;
  if (response.ok) {
    console.info(redact(request, status));
    return;
  }
  const body = await response
    .clone()
    .text()
    .catch(() => '[unreadable body]');
  const message = redact(request, `${status} ${body || '[empty body]'}`);
  console.error(message);
}

export const fetchRequest = up(fetch, () => ({
  onRequest: async (request) => {
    const body = request.body ? await request.clone().text() : '';
    console.info(redact(request, `[${request.method}] ${request.url}${body ? ` ${body}` : ''}`));
  },
  onResponse: logResponse,
  onError: (error, request) => {
    console.error(redact(request, `[${request.method}] ${request.url} ${String(error)}`));
  },
  onRetry: async ({ attempt, request, response, error }) => {
    if (response && !error) await logResponse(response, request);
    const reason = error instanceof Error ? error.message : `HTTP ${response?.status}`;
    console.warn(redact(request, `Retrying ${request.method} ${new URL(request.url).pathname} (retry ${attempt}): ${reason}`));
  },
  retry: {
    when: ({ request, response, error }) => {
      if (request.method !== 'GET' || request.signal.aborted) return false;
      return error instanceof TypeError || (response !== undefined && RETRYABLE_STATUSES.has(response.status));
    },
  },
}));
