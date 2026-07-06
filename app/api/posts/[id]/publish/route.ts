import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { posts } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { isPublishRateLimited } from '@/lib/rateLimit';
import { publishPost } from '@/lib/linkedin/publish';
import { z } from 'zod';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

/**
 * POST /api/posts/[id]/publish
 * Publishes a draft post immediately to LinkedIn.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate user session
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

    // 3. Verify post ownership
    const [post] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // 4. Rate Limiting check (Max 10 publish requests per minute)
    const rateLimited = await isPublishRateLimited(userId);
    if (rateLimited) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait before publishing again.' },
        { status: 429 }
      );
    }

    // 5. Trigger publishing service
    const result = await publishPost(userId, postId);

    if (result.status === 'published') {
      return NextResponse.json({
        status: 'published',
        urn: result.urn,
        commentFailed: result.commentFailed,
      });
    }

    // Handled LinkedIn publish failure
    return NextResponse.json(
      {
        status: 'failed',
        reason: result.reason,
        detail: result.detail,
      },
      { status: 400 }
    );
  } catch (error: unknown) {
    console.error('Error in publish route:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: String(error) },
      { status: 500 }
    );
  }
}
