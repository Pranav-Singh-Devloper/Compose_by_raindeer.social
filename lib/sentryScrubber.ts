export interface SentryEvent {
  request?: {
    url?: string;
    headers?: Record<string, string>;
    data?: unknown;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/**
 * Scrubs credentials and request bodies from Sentry events to prevent leaks.
 */
export function scrubEvent(event: SentryEvent): SentryEvent {
  if (!event) return event;

  // 1. Deep serialize and mask patterns of Groq / Tavily keys
  let serialized = JSON.stringify(event);

  const groqRegex = /gsk_[A-Za-z0-9]+/g;
  const tavilyRegex = /tvly-[A-Za-z0-9-]+/g;

  serialized = serialized.replace(groqRegex, '[SCRUBBED_GROQ_KEY]');
  serialized = serialized.replace(tavilyRegex, '[SCRUBBED_TAVILY_KEY]');

  const scrubbed: SentryEvent = JSON.parse(serialized);

  // 2. Scrub specific auth headers in the request details
  if (scrubbed.request?.headers) {
    const headers = scrubbed.request.headers;
    for (const key of Object.keys(headers)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'authorization' || lowerKey === 'x-api-key') {
        headers[key] = '[SCRUBBED_HEADER]';
      }
    }
  }

  // 3. Scrub request bodies on all proxy endpoints
  if (scrubbed.request?.url && scrubbed.request.url.includes('/api/proxy/')) {
    if (scrubbed.request.data) {
      scrubbed.request.data = '[SCRUBBED_BODY]';
    }
  }

  return scrubbed;
}
