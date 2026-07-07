import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections, styleProfiles, auditLog } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { GET as exportHandler } from '../../app/api/account/export/route';
import { DELETE as deleteHandler } from '../../app/api/account/route';
import * as qstash from '../../lib/schedule/qstash';

// Mock Auth.js
vi.mock('../../auth', () => {
  return {
    auth: vi.fn(),
  };
});

describe('Account Export and Delete Integration Tests', () => {
  let testUser: typeof users.$inferSelect | null = null;
  const mockQStashMsgId = `mock_qstash_${Date.now()}`;

  beforeAll(async () => {
    // 1. Create a test user
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-account-${Date.now()}`,
        name: 'Account Test User',
        email: 'account-test@raindeer.social',
      })
      .returning();
    testUser = user;

    // Mock session auth to return our test user
    const { auth } = await import('../../auth');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (auth as any).mockResolvedValue({
      user: {
        id: testUser.id,
        name: testUser.name,
        email: testUser.email,
      },
    });

    // 2. Create connections (encrypted)
    await db.insert(linkedinConnections).values({
      userId: testUser.id,
      personUrn: `urn:li:person:${testUser.liSub}`,
      accessTokenEnc: encrypt('fake-access-token'),
      refreshTokenEnc: encrypt('fake-refresh-token'),
      tokenExpiresAt: new Date(Date.now() + 1000 * 3600),
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });

    // 3. Create a scheduled post (with QStash message ID) and a draft post
    await db.insert(posts).values([
      {
        userId: testUser.id,
        bodyRaw: 'Scheduled post content',
        bodyFormatted: 'Scheduled post content',
        status: 'scheduled',
        qstashMessageId: mockQStashMsgId,
        scheduledAt: new Date(Date.now() + 1000 * 3600),
      },
      {
        userId: testUser.id,
        bodyRaw: 'Draft post content',
        bodyFormatted: 'Draft post content',
        status: 'draft',
      },
    ]);

    // 4. Create style profile
    await db.insert(styleProfiles).values({
      userId: testUser.id,
      samples: [{ text: 'Style sample' }],
      derived: { tone: 'professional' },
    });

    // 5. Create audit logs
    await db.insert(auditLog).values({
      userId: testUser.id,
      action: 'sign_in',
      meta: {},
    });
  });

  afterAll(async () => {
    // Cleanup if delete fails
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser.id));
    }
  });

  it('GET /api/account/export should download complete user profile and history, but exclude tokens', async () => {
    const res = await exportHandler();
    expect(res.status).toBe(200);

    const data = await res.json();

    // Verify correct user details are returned
    expect(data.profile.id).toBe(testUser!.id);
    expect(data.profile.email).toBe('account-test@raindeer.social');

    // Verify encrypted tokens are ABSENT from the export payload
    expect(data.linkedinConnection).toBeDefined();
    expect(data.linkedinConnection).not.toBeNull();
    expect(data.linkedinConnection.accessTokenEnc).toBeUndefined();
    expect(data.linkedinConnection.refreshTokenEnc).toBeUndefined();
    expect(data.linkedinConnection.personUrn).toContain(testUser!.liSub);

    // Verify other database tables are captured
    expect(data.posts).toHaveLength(2);
    expect(data.styleProfile).toBeDefined();
    expect(data.styleProfile.derived.tone).toBe('professional');
    expect(data.auditLog).toHaveLength(1);
    expect(data.auditLog[0].action).toBe('sign_in');
  });

  it('DELETE /api/account should cancel QStash messages and wipe all tables with cascade deletion', async () => {
    // Spy on cancelSchedule to verify it is called for the scheduled post
    const cancelSpy = vi.spyOn(qstash, 'cancelSchedule').mockImplementation(() => Promise.resolve());

    const res = await deleteHandler();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);

    // Verify QStash cancellation was triggered
    expect(cancelSpy).toHaveBeenCalledWith(mockQStashMsgId);

    // Verify user row is gone
    const [deletedUser] = await db.select().from(users).where(eq(users.id, testUser!.id)).limit(1);
    expect(deletedUser).toBeUndefined();

    // Verify cascading deletes wiped out all other tables
    const postsRemaining = await db.select().from(posts).where(eq(posts.userId, testUser!.id));
    expect(postsRemaining).toHaveLength(0);

    const connectionsRemaining = await db.select().from(linkedinConnections).where(eq(linkedinConnections.userId, testUser!.id));
    expect(connectionsRemaining).toHaveLength(0);

    const styleProfilesRemaining = await db.select().from(styleProfiles).where(eq(styleProfiles.userId, testUser!.id));
    expect(styleProfilesRemaining).toHaveLength(0);

    const auditLogsRemaining = await db.select().from(auditLog).where(eq(auditLog.userId, testUser!.id));
    expect(auditLogsRemaining).toHaveLength(0);

    // Clean up spy
    cancelSpy.mockRestore();
    testUser = null; // Mark as deleted so afterAll skips cleanup
  });
});
