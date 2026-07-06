import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections, auditLog } from '../../lib/db/schema';
import { eq, and, or, like } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { GET } from '../../app/api/cron/token-nudge/route';
import { NextRequest } from 'next/server';

const { mockSendMail } = vi.hoisted(() => {
  return { mockSendMail: vi.fn().mockResolvedValue({ messageId: 'test_nudge_mail_123' }) };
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

describe('Token Expiration Nudge Cron Integration Tests', () => {
  let userAtRisk: typeof users.$inferSelect | null = null;
  let userSafe: typeof users.$inferSelect | null = null;

  const originalEnv = process.env;

  beforeAll(async () => {
    process.env = {
      ...originalEnv,
      CRON_SECRET: 'test_cron_secret',
      SMTP_HOST: 'smtp.mail.com',
      SMTP_USER: 'test-user',
      SMTP_PASS: 'test-pass',
      MAIL_FROM: 'notify@raindeer.social',
    };

    // Clean up potential leftovers
    await db.delete(users).where(
      or(
        like(users.email, 'risk@test.com'),
        like(users.email, 'safe@test.com'),
        like(users.liSub, 'temp-sub-nudge-%')
      )
    );

    // User A: Token expires in 5 days (At Risk)
    const [uAtRisk] = await db
      .insert(users)
      .values({
        liSub: `temp-sub-nudge-risk-${Date.now()}`,
        name: 'Risk User',
        email: 'risk@test.com',
      })
      .returning();
    userAtRisk = uAtRisk;

    const atRiskExpires = new Date(Date.now() + 5 * 24 * 3600 * 1000);
    await db.insert(linkedinConnections).values({
      userId: userAtRisk!.id,
      personUrn: `urn:li:person:${userAtRisk!.liSub}`,
      accessTokenEnc: encrypt('token-1'),
      tokenExpiresAt: atRiskExpires,
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });

    // Create a scheduled post for User A
    await db.insert(posts).values({
      userId: userAtRisk!.id,
      bodyRaw: 'At risk scheduled post',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 2 * 24 * 3600 * 1000),
    });

    // User B: Token expires in 15 days (Safe)
    const [uSafe] = await db
      .insert(users)
      .values({
        liSub: `temp-sub-nudge-safe-${Date.now()}`,
        name: 'Safe User',
        email: 'safe@test.com',
      })
      .returning();
    userSafe = uSafe;

    const safeExpires = new Date(Date.now() + 15 * 24 * 3600 * 1000);
    await db.insert(linkedinConnections).values({
      userId: userSafe!.id,
      personUrn: `urn:li:person:${userSafe!.liSub}`,
      accessTokenEnc: encrypt('token-2'),
      tokenExpiresAt: safeExpires,
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });

    // Create a scheduled post for User B
    await db.insert(posts).values({
      userId: userSafe!.id,
      bodyRaw: 'Safe scheduled post',
      status: 'scheduled',
      scheduledAt: new Date(Date.now() + 2 * 24 * 3600 * 1000),
    });
  });

  afterAll(async () => {
    process.env = originalEnv;
    if (userAtRisk) {
      await db.delete(users).where(eq(users.id, userAtRisk!.id));
    }
    if (userSafe) {
      await db.delete(users).where(eq(users.id, userSafe!.id));
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return 401 when Authorization header is incorrect or missing', async () => {
    const reqNoAuth = new NextRequest('http://localhost:3000/api/cron/token-nudge');
    const resNoAuth = await GET(reqNoAuth);
    expect(resNoAuth.status).toBe(401);

    const reqBadAuth = new NextRequest('http://localhost:3000/api/cron/token-nudge', {
      headers: {
        authorization: 'Bearer bad_secret',
      },
    });
    const resBadAuth = await GET(reqBadAuth);
    expect(resBadAuth.status).toBe(401);
  });

  it('should successfully nudge only at-risk user A, and skip user B', async () => {
    mockSendMail.mockClear();

    const req = new NextRequest('http://localhost:3000/api/cron/token-nudge', {
      headers: {
        authorization: 'Bearer test_cron_secret',
      },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    
    expect(data.success).toBe(true);
    expect(data.results.usersEvaluated).toBe(1); // Only User A matches criteria (< 10 days)
    expect(data.results.nudgesSent).toBe(1);

    // Verify email was sent to risk@test.com
    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(mockSendMail.mock.calls[0][0].to).toBe('risk@test.com');

    // Verify auditLog entry
    const [log] = await db
      .select()
      .from(auditLog)
      .where(
        and(
          eq(auditLog.userId, userAtRisk!.id),
          eq(auditLog.action, 'mail_sent_reauth_nudge')
        )
      )
      .limit(1);
    expect(log).toBeDefined();

    // Trigger cron again: should skip User A due to 7-day deduplication
    mockSendMail.mockClear();
    
    const secondReq = new NextRequest('http://localhost:3000/api/cron/token-nudge', {
      headers: {
        authorization: 'Bearer test_cron_secret',
      },
    });
    const secondRes = await GET(secondReq);
    expect(secondRes.status).toBe(200);
    const secondData = await secondRes.json();
    
    expect(secondData.results.nudgesSent).toBe(0);
    expect(secondData.results.skippedDeduplicated).toBe(1);
    expect(mockSendMail).not.toHaveBeenCalled();
  });
});
