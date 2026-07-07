import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { users, posts } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { cancelSchedule } from '@/lib/schedule/qstash';

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. Fetch all scheduled posts for this user to cancel QStash messages
    const scheduledPosts = await db
      .select({ qstashMessageId: posts.qstashMessageId })
      .from(posts)
      .where(and(eq(posts.userId, userId), eq(posts.status, 'scheduled')));

    // 2. Best-effort parallel QStash cancels
    const cancelPromises = scheduledPosts
      .map((p) => p.qstashMessageId)
      .filter((id): id is string => !!id)
      .map(async (messageId) => {
        try {
          await cancelSchedule(messageId);
        } catch (error) {
          // Log and catch so user deletion is not blocked by transient Upstash failures
          console.error(`Failed to cancel QStash schedule ${messageId}:`, error);
        }
      });

    await Promise.all(cancelPromises);

    // 3. Synchronously delete the user. Foreign key constraints with onDelete: cascade
    // will automatically wipe linkedinConnections, posts, styleProfiles, and auditLogs.
    await db.delete(users).where(eq(users.id, userId));

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Error deleting account:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
