import '../../scripts/loadEnv';
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { db } from '../../lib/db/client';
import { users, posts, linkedinConnections } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import { encrypt } from '../../lib/crypto';
import { POST, DELETE } from '../../app/api/posts/[id]/schedule/route';
import { NextRequest } from 'next/server';

const publishJSONMock = vi.fn();
const deleteMock = vi.fn();

vi.mock('@upstash/qstash', () => {
  return {
    Client: vi.fn().mockImplementation(() => ({
      publishJSON: publishJSONMock,
      messages: {
        delete: deleteMock,
      },
    })),
  };
});

vi.mock('@/auth', () => {
  return {
    auth: vi.fn(),
  };
});

import { auth } from '@/auth';

describe('Schedule API Routes Integration Tests', () => {
  let testUser: typeof users.$inferSelect | null = null;
  let testPost: typeof posts.$inferSelect | null = null;

  beforeAll(async () => {
    // 1. Setup test user
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-sub-sched-api-${Date.now()}`,
        name: 'Test Schedule User',
        email: 'sched-api@test.com',
      })
      .returning();
    testUser = user;

    // 2. Setup connection with expiry set to 2 hours from now
    const tokenExpiresAt = new Date(Date.now() + 2 * 3600 * 1000);
    const accessTokenEnc = encrypt('valid-api-token');
    await db.insert(linkedinConnections).values({
      userId: testUser!.id,
      personUrn: `urn:li:person:${testUser!.liSub}`,
      accessTokenEnc,
      tokenExpiresAt,
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });
  });

  afterAll(async () => {
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser!.id));
    }
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth as unknown as () => Promise<{ user: { id: string } | null }>).mockResolvedValue({
      user: {
        id: testUser!.id,
      },
    });
  });

  it('should successfully schedule a draft post and store messageId and scheduledAt in DB', async () => {
    publishJSONMock.mockResolvedValueOnce({ messageId: 'msg_98765' });

    // Create draft post
    const [post] = await db
      .insert(posts)
      .values({
        userId: testUser!.id,
        bodyRaw: 'Draft content for scheduling',
        status: 'draft',
      })
      .returning();
    testPost = post;

    const scheduledAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const req = new NextRequest(`http://localhost:3000/api/posts/${testPost!.id}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledAt }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: testPost!.id }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe('scheduled');
    expect(data.qstashMessageId).toBe('msg_98765');
    expect(data.warning).toBeUndefined();

    // Verify DB
    const [dbPost] = await db.select().from(posts).where(eq(posts.id, testPost!.id)).limit(1);
    expect(dbPost.status).toBe('scheduled');
    expect(dbPost.qstashMessageId).toBe('msg_98765');
    expect(new Date(dbPost.scheduledAt!).toISOString()).toBe(scheduledAt);
  });

  it('should reschedule an already scheduled post, cancelling the old message', async () => {
    publishJSONMock.mockResolvedValueOnce({ messageId: 'msg_new_456' });
    deleteMock.mockResolvedValueOnce(undefined);

    const rescheduledTime = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const req = new NextRequest(`http://localhost:3000/api/posts/${testPost!.id}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledAt: rescheduledTime }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: testPost!.id }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe('scheduled');
    expect(data.qstashMessageId).toBe('msg_new_456');

    // Verify cancel was triggered for the old message id 'msg_98765'
    expect(deleteMock).toHaveBeenCalledWith('msg_98765');

    // Verify DB
    const [dbPost] = await db.select().from(posts).where(eq(posts.id, testPost!.id)).limit(1);
    expect(dbPost.status).toBe('scheduled');
    expect(dbPost.qstashMessageId).toBe('msg_new_456');
    expect(new Date(dbPost.scheduledAt!).toISOString()).toBe(rescheduledTime);
  });

  it('should return a warning if scheduled time is after tokenExpiresAt', async () => {
    publishJSONMock.mockResolvedValueOnce({ messageId: 'msg_warning_789' });
    deleteMock.mockResolvedValueOnce(undefined);

    // Connection expires in 2 hours, schedule for 3 hours out
    const farFutureTime = new Date(Date.now() + 3 * 3600 * 1000).toISOString();
    const req = new NextRequest(`http://localhost:3000/api/posts/${testPost!.id}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledAt: farFutureTime }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: testPost!.id }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.warning).toBe('token_expires_first');
  });

  it('should successfully cancel a scheduled post and return it to draft state', async () => {
    deleteMock.mockResolvedValueOnce(undefined);

    const req = new NextRequest(`http://localhost:3000/api/posts/${testPost!.id}/schedule`, {
      method: 'DELETE',
    });

    const res = await DELETE(req, { params: Promise.resolve({ id: testPost!.id }) });
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.status).toBe('draft');

    // Verify DB
    const [dbPost] = await db.select().from(posts).where(eq(posts.id, testPost!.id)).limit(1);
    expect(dbPost.status).toBe('draft');
    expect(dbPost.scheduledAt).toBeNull();
    expect(dbPost.qstashMessageId).toBeNull();
  });
});
