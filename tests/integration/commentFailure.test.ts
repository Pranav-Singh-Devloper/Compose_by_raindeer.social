import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { publishPost } from '../../lib/linkedin/publish';

describe('LinkedIn Comment Failure Integration Test', () => {
  let testUser: typeof users.$inferSelect | null = null;
  let testPost: typeof posts.$inferSelect | null = null;

  beforeAll(async () => {
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-comment-fail-${Date.now()}`,
        name: 'Test Comment Fail User',
        email: 'commentfail@test.com',
      })
      .returning();
    testUser = user;

    const accessTokenEnc = encrypt('valid-token-for-comment-fail');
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

  it('should publish the post successfully but flag commentFailed = true if comment endpoint fails', async () => {
    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Post with comment',
        bodyFormatted: 'Post with comment',
        firstComment: 'This comment will fail',
        status: 'draft',
      })
      .returning();
    testPost = post;

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        if (url.includes('/v2/userinfo')) {
          return Promise.resolve(
            new Response(JSON.stringify({ sub: testUser!.liSub }), {
              status: 200,
            })
          );
        }
        if (url.includes('/rest/posts')) {
          return Promise.resolve(
            new Response(null, {
              status: 201,
              headers: {
                'x-restli-id': 'urn:li:share:successCommentTest123',
              },
            })
          );
        }
        if (url.includes('/comments')) {
          // Simulate comment request failure
          return Promise.resolve(
            new Response(JSON.stringify({ error: 'forbidden' }), {
              status: 403,
            })
          );
        }
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      const result = await publishPost(testUser!.id, testPost!.id);

      expect(result.status).toBe('published');
      if (result.status === 'published') {
        expect(result.urn).toBe('urn:li:share:successCommentTest123');
        expect(result.commentFailed).toBe(true);
      }

      // Verify DB updates
      const [finalPost] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, testPost.id))
        .limit(1);

      expect(finalPost.status).toBe('published');
      expect(finalPost.liPostUrn).toBe('urn:li:share:successCommentTest123');
      expect(finalPost.commentFailed).toBe(true);
    } finally {
      global.fetch = originalFetch;
    }
  });
});
