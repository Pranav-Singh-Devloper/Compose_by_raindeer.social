import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const { mockVerify } = vi.hoisted(() => {
  return { mockVerify: vi.fn() };
});

vi.mock('@upstash/qstash', () => {
  return {
    Receiver: vi.fn().mockImplementation(() => ({
      verify: mockVerify,
    })),
  };
});

import { POST } from '../../app/api/jobs/publish/route';

describe('Webhook Signature Security tests', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'production', // force signature verification execution
      QSTASH_CURRENT_SIGNING_KEY: 'key_1',
      QSTASH_NEXT_SIGNING_KEY: 'key_2',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return 401 if upstash-signature header is missing', async () => {
    const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
      method: 'POST',
      body: JSON.stringify({ postId: 'c4e403d6-4444-4444-4444-c4e403d64444' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const text = await res.text();
    expect(text).toContain('Missing upstash-signature header');
  });

  it('should return 401 if signature validation fails', async () => {
    mockVerify.mockResolvedValueOnce(false); // Invalid signature

    const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
      method: 'POST',
      headers: {
        'upstash-signature': 'invalid_sig',
      },
      body: JSON.stringify({ postId: 'c4e403d6-4444-4444-4444-c4e403d64444' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const text = await res.text();
    expect(text).toContain('Invalid upstash signature');
  });
});
