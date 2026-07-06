import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { publishPost } from '../../lib/linkedin/publish';

describe('LinkedIn Auth Failure Integration Test', () => {
  let testUser: typeof users.$inferSelect | null = null;
  let testPost: typeof posts.$inferSelect | null = null;

  beforeAll(async () => {
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-auth-fail-${Date.now()}`,
        name: 'Test Auth Fail User',
        email: 'authfail@test.com',
      })
      .returning();
    testUser = user;

    const accessTokenEnc = encrypt('invalid-expired-token');
    await db.insert(linkedinConnections).values({
      userId: testUser.id,
      personUrn: `urn:li:person:${testUser.liSub}`,
      accessTokenEnc,
      tokenExpiresAt: new Date(Date.now() + 1000 * 3600),
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });
  });

  afterAll(async () => {
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser.id));
    }
  });

  it('should transition post status to failed:auth when preflight userinfo returns 401 Unauthorized', async () => {
    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Auth failure post',
        bodyFormatted: 'Auth failure post',
        status: 'draft',
      })
      .returning();
    testPost = post;

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        if (url.includes('/v2/userinfo')) {
          // Simulate expired/invalid credentials
          return Promise.resolve(
            new Response(JSON.stringify({ error: 'unauthorized' }), {
              status: 401,
            })
          );
        }
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      const result = await publishPost(testUser!.id, testPost!.id);

      expect(result.status).toBe('failed');
      if (result.status === 'failed') {
        expect(result.reason).toBe('auth');
        expect(result.detail).toContain('Preflight authentication check failed: expired');
      }

      // Verify DB updates
      const [finalPost] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, testPost.id))
        .limit(1);

      expect(finalPost.status).toBe('failed');
      expect(finalPost.failReason).toBe('auth');
      expect(finalPost.failDetail).toBe('Preflight authentication check failed: expired');
    } finally {
      global.fetch = originalFetch;
    }
  });
});
