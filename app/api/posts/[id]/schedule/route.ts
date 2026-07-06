import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { posts, linkedinConnections } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { schedulePublish, cancelSchedule } from '@/lib/schedule/qstash';
import { z } from 'zod';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const bodySchema = z.object({
  scheduledAt: z.string().datetime(),
});

/**
 * POST /api/posts/[id]/schedule
 * Schedules or reschedules a post for future LinkedIn publishing.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate user
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    // 2. Validate path parameter
    const { id } = await params;
    const parsedParams = paramsSchema.safeParse({ id });
    if (!parsedParams.success) {
      return NextResponse.json({ error: 'Invalid post ID format' }, { status: 400 });
    }
    const postId = parsedParams.data.id;

    // 3. Validate body
    const bodyJson = await req.json().catch(() => ({}));
    const parsedBody = bodySchema.safeParse(bodyJson);
    if (!parsedBody.success) {
      return NextResponse.json({ error: 'Invalid or missing scheduledAt ISO datetime string.' }, { status: 400 });
    }
    const scheduledAtStr = parsedBody.data.scheduledAt;
    const scheduledAt = new Date(scheduledAtStr);

    // Verify scheduledAt is at least 5 minutes in the future
    const minFuture = new Date(Date.now() + 5 * 60 * 1000);
    if (scheduledAt < minFuture) {
      return NextResponse.json(
        { error: 'Scheduled time must be at least 5 minutes in the future.' },
        { status: 400 }
      );
    }

    // 4. Fetch user's post & connection to inspect state
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Enforce valid status transition: draft, failed, or scheduled
    if (post.status !== 'draft' && post.status !== 'failed' && post.status !== 'scheduled') {
      return NextResponse.json(
        { error: `Cannot schedule post with status '${post.status}'` },
        { status: 400 }
      );
    }

    const [connection] = await db
      .select()
      .from(linkedinConnections)
      .where(eq(linkedinConnections.userId, userId))
      .limit(1);

    // 5. reschedules previous message if currently scheduled
    if (post.status === 'scheduled' && post.qstashMessageId) {
      await cancelSchedule(post.qstashMessageId);
    }

    // 6. Schedule publish on QStash
    let messageId: string;
    try {
      messageId = await schedulePublish(postId, scheduledAt);
    } catch (err: unknown) {
      console.error('QSTASH ERROR IN SCHEDULE ROUTE:', err);
      const msg = err instanceof Error ? err.message : String(err);
      return NextResponse.json(
        { error: 'Failed to queue job with Upstash QStash.', detail: msg },
        { status: 500 }
      );
    }

    // 7. Update post row in database in a single transaction-like update
    try {
      await db
        .update(posts)
        .set({
          status: 'scheduled',
          scheduledAt,
          qstashMessageId: messageId,
          failReason: null,
          failDetail: null,
          updatedAt: new Date(),
        })
        .where(and(eq(posts.id, postId), eq(posts.userId, userId)));
    } catch (dbErr: unknown) {
      // If DB update fails, attempt to rollback the QStash schedule
      await cancelSchedule(messageId);
      throw dbErr;
    }

    // 8. Connection token guard check
    let warning: string | undefined;
    if (connection && scheduledAt > connection.tokenExpiresAt) {
      warning = 'token_expires_first';
    }

    return NextResponse.json({
      status: 'scheduled',
      scheduledAt: scheduledAtStr,
      qstashMessageId: messageId,
      warning,
    });
  } catch (error: unknown) {
    console.error('Error in schedule POST route:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: msg },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/posts/[id]/schedule
 * Cancels scheduling for a post and returns it to draft state.
 */
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate user
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.user.id;

    // 2. Validate path parameter
    const { id } = await params;
    const parsedParams = paramsSchema.safeParse({ id });
    if (!parsedParams.success) {
      return NextResponse.json({ error: 'Invalid post ID format' }, { status: 400 });
    }
    const postId = parsedParams.data.id;

    // 3. Fetch post
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (post.status !== 'scheduled') {
      return NextResponse.json({ error: 'Post is not scheduled.' }, { status: 400 });
    }

    // 4. Cancel message on QStash
    if (post.qstashMessageId) {
      await cancelSchedule(post.qstashMessageId);
    }

    // 5. Update DB status back to draft
    await db
      .update(posts)
      .set({
        status: 'draft',
        scheduledAt: null,
        qstashMessageId: null,
        updatedAt: new Date(),
      })
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)));

    return NextResponse.json({ status: 'draft' });
  } catch (error: unknown) {
    console.error('Error in schedule DELETE route:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: msg },
      { status: 500 }
    );
  }
}
