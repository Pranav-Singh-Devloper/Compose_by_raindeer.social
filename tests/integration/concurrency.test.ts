import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { publishPost } from '../../lib/linkedin/publish';

describe('LinkedIn Concurrency Idempotency Integration Test', () => {
  let testUser: typeof users.$inferSelect | null = null;
  let testPost: typeof posts.$inferSelect | null = null;

  beforeAll(async () => {
    // 1. Create a clean test user
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-concurrency-${Date.now()}`,
        name: 'Test Concurrency User',
        email: 'concurrency@test.com',
      })
      .returning();
    testUser = user;

    // 2. Add connection with valid mock encryption tokens
    const accessTokenEnc = encrypt('mock-token-123');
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
    // Clean up all rows
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser.id));
    }
  });

  it('should only publish the post once under concurrent triggers using raw PG transactions', async () => {
    // Create a new draft post
    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Concurrent post test',
        bodyFormatted: 'Concurrent post test',
        status: 'draft',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    testPost = post;

    // Spy on global fetch calls
    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        if (url.includes('/v2/userinfo')) {
          return Promise.resolve(
            new Response(JSON.stringify({ sub: testUser!.liSub }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            })
          );
        }
        if (url.includes('/rest/posts')) {
          return Promise.resolve(
            new Response(null, {
              status: 201,
              headers: {
                'x-restli-id': 'urn:li:share:success123',
              },
            })
          );
        }
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      // Fire two concurrent publishes
      const results = await Promise.all([
        publishPost(testUser!.id, testPost!.id),
        publishPost(testUser!.id, testPost!.id),
      ]);

      console.log('CONCURRENCY TEST RESULTS:', results);

      // Check results: One must succeed. The other either succeeds (idempotency fallback) or fails with "already in progress"
      const successCount = results.filter((r) => r.status === 'published').length;
      const inProgressCount = results.filter(
        (r) => r.status === 'failed' && r.detail === 'Publish already in progress.'
      ).length;
      
      expect(successCount + inProgressCount).toBe(2);
      expect(successCount).toBeGreaterThanOrEqual(1);

      // Verify that the publish REST endpoint was only called exactly once
      const publishCalls = fetchSpy.mock.calls.filter((call) =>
        (call[0] as string).includes('/rest/posts')
      );
      expect(publishCalls.length).toBe(1);

      // Verify final post state in database
      const [finalPost] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, testPost.id))
        .limit(1);

      expect(finalPost.status).toBe('published');
      expect(finalPost.liPostUrn).toBe('urn:li:share:success123');
    } finally {
      global.fetch = originalFetch;
    }
  });
});
