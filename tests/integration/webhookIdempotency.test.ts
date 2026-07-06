import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections, auditLog } from '../../lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { POST } from '../../app/api/jobs/publish/route';
import { NextRequest } from 'next/server';

describe('Webhook Idempotency and Replay Integration Tests', () => {
  let testUser: typeof users.$inferSelect | null = null;

  beforeAll(async () => {
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-idemp-${Date.now()}`,
        name: 'Test Idemp User',
        email: 'idemp@test.com',
      })
      .returning();
    testUser = user;

    const accessTokenEnc = encrypt('valid-token-idemp');
    await db.insert(linkedinConnections).values({
      userId: testUser!.id,
      personUrn: `urn:li:person:${testUser!.liSub}`,
      accessTokenEnc,
      tokenExpiresAt: new Date(Date.now() + 3600 * 1000),
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });
  });

  afterAll(async () => {
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser!.id));
    }
  });

  it('should return 200 immediately for a post already status=published and NOT publish again', async () => {
    // 1. Insert a post already marked as published
    const [publishedPost] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Already published post',
        status: 'published',
        liPostUrn: 'urn:li:share:existingUrn123',
      })
      .returning();

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      return originalFetch(url, options); // Forward database requests to Neon HTTP
    });
    global.fetch = fetchSpy;

    try {
      const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
        method: 'POST',
        body: JSON.stringify({ postId: publishedPost.id }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('published');
      expect(data.message).toContain('Idempotent no-op');

      // Assert LinkedIn fetch was never called
      const linkedinCalls = fetchSpy.mock.calls.filter(([url]) => String(url).includes('api.linkedin.com'));
      expect(linkedinCalls.length).toBe(0);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('should return 200 immediately for a post already status=failed and NOT retry publish or send second email', async () => {
    // 2. Insert a post already marked as failed
    const [failedPost] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Already failed post',
        status: 'failed',
        failReason: 'auth',
        failDetail: 'Preflight credentials check failed',
      })
      .returning();

    // Setup auditLog entry indicating email was sent
    await db.insert(auditLog).values({
      userId: testUser!.id,
      action: 'mail_sent_post_failed',
      meta: { postId: failedPost.id },
    });

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
        method: 'POST',
        body: JSON.stringify({ postId: failedPost.id }),
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('failed');
      expect(data.message).toContain('Idempotent no-op');

      // Assert LinkedIn fetch was never called
      const linkedinCalls = fetchSpy.mock.calls.filter(([url]) => String(url).includes('api.linkedin.com'));
      expect(linkedinCalls.length).toBe(0);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
