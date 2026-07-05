import { describe, it, expect } from 'vitest';
import { scrubEvent, SentryEvent } from './sentryScrubber';

describe('Sentry Scrubber', () => {
  it('should mask Groq and Tavily keys anywhere in the event structure', () => {
    const event: SentryEvent = {
      message: 'Failed to authenticate with key gsk_abcdef1234567890abcdef1234567890abcdef1234',
      extra: {
        rawResponse: 'Error: invalid key tvly-search-key-1234-abcd',
      },
    };

    const scrubbed = scrubEvent(event);

    expect(scrubbed.message).toBe('Failed to authenticate with key [SCRUBBED_GROQ_KEY]');
    expect((scrubbed.extra as Record<string, string>)?.rawResponse).toBe('Error: invalid key [SCRUBBED_TAVILY_KEY]');
  });

  it('should strip Authorization and x-api-key headers from requests', () => {
    const event: SentryEvent = {
      request: {
        url: 'http://localhost:3000/api/posts',
        headers: {
          'Authorization': 'Bearer gsk_somekey',
          'x-api-key': 'tvly-somekey',
          'Content-Type': 'application/json',
        },
      },
    };

    const scrubbed = scrubEvent(event);

    expect(scrubbed.request?.headers?.['Authorization']).toBe('[SCRUBBED_HEADER]');
    expect(scrubbed.request?.headers?.['x-api-key']).toBe('[SCRUBBED_HEADER]');
    expect(scrubbed.request?.headers?.['Content-Type']).toBe('application/json');
  });

  it('should strip data body completely for requests on proxy routes', () => {
    const event: SentryEvent = {
      request: {
        url: 'http://localhost:3000/api/proxy/groq',
        headers: {
          'Content-Type': 'application/json',
        },
        data: {
          model: 'llama-3.3-70b',
          messages: [{ role: 'user', content: 'Secret prompt content' }],
        },
      },
    };

    const scrubbed = scrubEvent(event);

    expect(scrubbed.request?.data).toBe('[SCRUBBED_BODY]');
  });

  it('should not strip data body for non-proxy routes', () => {
    const event: SentryEvent = {
      request: {
        url: 'http://localhost:3000/api/posts',
        headers: {
          'Content-Type': 'application/json',
        },
        data: {
          title: 'My draft post',
        },
      },
    };

    const scrubbed = scrubEvent(event);

    expect(scrubbed.request?.data).toEqual({ title: 'My draft post' });
  });
});
