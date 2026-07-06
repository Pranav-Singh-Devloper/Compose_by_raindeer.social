import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections, auditLog } from '../../lib/db/schema';
import { eq, and, or, like } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { NextRequest } from 'next/server';

const { mockSendMail } = vi.hoisted(() => {
  return { mockSendMail: vi.fn().mockResolvedValue({ messageId: 'test_mail_123' }) };
});

vi.mock('nodemailer', () => {
  return {
    default: {
      createTransport: vi.fn().mockImplementation(() => ({
        sendMail: mockSendMail,
      })),
    },
  };
});

import { POST } from '../../app/api/jobs/publish/route';

describe('Webhook Failure Handling: Transient vs Terminal', () => {
  let testUser: typeof users.$inferSelect | null = null;

  beforeAll(async () => {
    // Clean up potential leftovers
    await db.delete(users).where(
      or(
        like(users.email, 'fail-handler@test.com'),
        like(users.liSub, 'test-sub-fail-hndl-%')
      )
    );

    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-fail-hndl-${Date.now()}`,
        name: 'Test Failure Handler User',
        email: 'fail-handler@test.com',
      })
      .returning();
    testUser = user;

    const accessTokenEnc = encrypt('valid-token-fail-handler');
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

  it('should return 500 on transient rate_limited failures to trigger QStash retry', async () => {
    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Transient failure post',
        status: 'draft',
      })
      .returning();

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        if (url.includes('/v2/userinfo')) {
          return Promise.resolve(
            new Response(JSON.stringify({ sub: testUser!.liSub }), { status: 200 })
          );
        }
        if (url.includes('/rest/posts')) {
          // Rate Limit response
          return Promise.resolve(
            new Response(JSON.stringify({ message: 'Rate limit exceeded' }), { status: 429 })
          );
        }
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
        method: 'POST',
        body: JSON.stringify({ postId: post.id }),
      });

      const res = await POST(req);
      expect(res.status).toBe(500);
      const text = await res.text();
      expect(text).toContain('Rate limit exceeded');

      // Post status should be marked failed in DB
      const [updatedPost] = await db.select().from(posts).where(eq(posts.id, post.id)).limit(1);
      expect(updatedPost.status).toBe('failed');
      expect(updatedPost.failReason).toBe('rate_limited');
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('should return 200 and send exactly one email on terminal auth failure', async () => {
    // Setup SMTP environment variables for this test to trigger transporter flow
    const originalEnv = process.env;
    process.env = {
      ...originalEnv,
      SMTP_HOST: 'smtp.mail.com',
      SMTP_USER: 'test-user',
      SMTP_PASS: 'test-pass',
      MAIL_FROM: 'notify@raindeer.social',
    };

    mockSendMail.mockClear();

    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Terminal auth failure post',
        status: 'draft',
      })
      .returning();

    const originalFetch = global.fetch;
    const fetchSpy = vi.fn().mockImplementation((url: string, options?: RequestInit) => {
      if (url.includes('api.linkedin.com')) {
        if (url.includes('/v2/userinfo')) {
          // preflight auth failure
          return Promise.resolve(
            new Response(JSON.stringify({ message: 'Token Expired' }), { status: 401 })
          );
        }
      }
      return originalFetch(url, options);
    });
    global.fetch = fetchSpy;

    try {
      const req = new NextRequest('http://localhost:3000/api/jobs/publish', {
        method: 'POST',
        body: JSON.stringify({ postId: post.id }),
      });

      // First webhook trigger
      const res = await POST(req);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('failed');
      expect(data.reason).toBe('auth');

      // Verify email was sent via nodemailer mock
      expect(mockSendMail).toHaveBeenCalledTimes(1);

      // Verify DB post state
      const [updatedPost] = await db.select().from(posts).where(eq(posts.id, post.id)).limit(1);
      expect(updatedPost.status).toBe('failed');
      expect(updatedPost.failReason).toBe('auth');

      // Verify auditLog has the mail sent entry
      const [mailLog] = await db
        .select()
        .from(auditLog)
        .where(
          and(
            eq(auditLog.userId, testUser!.id),
            eq(auditLog.action, 'mail_sent_post_failed')
          )
        )
        .limit(1);
      expect(mailLog).toBeDefined();

      // Trigger webhook a second time (Replay terminal failure) with a NEW Request object
      mockSendMail.mockClear();
      const replayReq = new NextRequest('http://localhost:3000/api/jobs/publish', {
        method: 'POST',
        body: JSON.stringify({ postId: post.id }),
      });

      const replayRes = await POST(replayReq);
      expect(replayRes.status).toBe(200);
      const replayData = await replayRes.json();
      expect(replayData.status).toBe('failed');
      expect(replayData.message).toContain('Idempotent no-op');

      // Verify no second email was sent
      expect(mockSendMail).not.toHaveBeenCalled();
    } finally {
      global.fetch = originalFetch;
      process.env = originalEnv;
    }
  });
});
