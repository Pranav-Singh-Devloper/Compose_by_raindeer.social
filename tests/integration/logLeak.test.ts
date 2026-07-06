import { test, expect, vi } from 'vitest';
import { handleProxyRequest } from '@/lib/proxyHelper';
import { scrubEvent } from '@/lib/sentryScrubber';

vi.mock('@/auth', () => ({
  auth: () => Promise.resolve({ user: { id: 'test-user-id' } }),
}));

test('Real generation path proxy flow does not leak keys', async () => {
  // Stub global fetch to simulate Groq API response
  const originalFetch = global.fetch;
  global.fetch = vi.fn().mockImplementation(() => {
    return Promise.resolve(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Mock response from Groq' } }]
        }),
        {
          status: 200,
          headers: new Headers({
            'Content-Type': 'application/json',
            'x-ratelimit-limit-requests': '14400',
            'x-ratelimit-remaining-requests': '14399',
          })
        }
      )
    );
  });

  try {
    const req = new Request('http://localhost/api/proxy/groq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer gsk_mockgroqkey12345',
        'x-api-key': 'tvly-mocktavilykey12345',
      },
      body: JSON.stringify({
        model: 'llama3-8b-8192',
        messages: [{ role: 'user', content: 'Generate a LinkedIn post about AI agents' }],
      }),
    });

    const response = await handleProxyRequest(req, 'groq', '/openai/v1/chat/completions', 'POST');
    expect(response.status).toBe(200);

    const bodyText = await response.text();
    expect(bodyText).toContain('Mock response from Groq');

    // Verify Sentry event scrubbing for proxy event structure
    const event = {
      request: {
        url: 'http://localhost/api/proxy/groq',
        headers: {
          'Authorization': 'Bearer gsk_mockgroqkey12345',
          'x-api-key': 'tvly-mocktavilykey12345',
        },
        data: {
          model: 'llama3-8b-8192',
          messages: [{ role: 'user', content: 'Generate a LinkedIn post about AI agents' }],
        }
      }
    };

    const scrubbed = scrubEvent(event);
    const serialized = JSON.stringify(scrubbed);

    // Assert that the raw keys are completely gone
    expect(serialized).not.toContain('gsk_');
    expect(serialized).not.toContain('tvly-');
    
    // Assert they were scrubbed via the proxy request rules (header/body replacement)
    expect(scrubbed.request?.headers?.['Authorization']).toBe('[SCRUBBED_HEADER]');
    expect(scrubbed.request?.headers?.['x-api-key']).toBe('[SCRUBBED_HEADER]');
    expect(scrubbed.request?.data).toBe('[SCRUBBED_BODY]');
  } finally {
    global.fetch = originalFetch;
  }
});
