import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { posts } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { isRateLimited } from '@/lib/rateLimit';
import { z } from 'zod';

const createSchema = z.object({
  bodyRaw: z.string().optional().default(''),
  bodyFormatted: z.string().optional().default(''),
  firstComment: z.string().optional().nullable(),
  framework: z.string().optional().nullable(),
  geography: z.string().optional().nullable(),
  format: z.string().optional().nullable(),
  niche: z.string().optional().nullable(),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  bodyRaw: z.string().optional(),
  bodyFormatted: z.string().optional(),
  firstComment: z.string().optional().nullable(),
  framework: z.string().optional().nullable(),
  geography: z.string().optional().nullable(),
  format: z.string().optional().nullable(),
  niche: z.string().optional().nullable(),
  status: z.enum(['draft', 'scheduled', 'publishing', 'published', 'failed']).optional(),
  scheduledAt: z.string().datetime().optional().nullable(),
});

const deleteSchema = z.object({
  id: z.string().uuid(),
});

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  if (await isRateLimited(userId)) {
    return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const statusParam = searchParams.get('status');

    if (id) {
      const [singlePost] = await db
        .select()
        .from(posts)
        .where(and(eq(posts.id, id), eq(posts.userId, userId)))
        .limit(1);

      if (!singlePost) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
      return NextResponse.json(singlePost);
    }

    const conditions = [eq(posts.userId, userId)];
    if (statusParam) {
      conditions.push(eq(posts.status, statusParam));
    }

    const userPosts = await db
      .select()
      .from(posts)
      .where(and(...conditions))
      .orderBy(desc(posts.updatedAt));
    return NextResponse.json(userPosts);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error', details: String(error) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  if (await isRateLimited(userId)) {
    return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Bad Request', details: parsed.error.format() }, { status: 400 });
    }

    const { bodyRaw, bodyFormatted, firstComment, framework, geography, format, niche } = parsed.data;

    const [newPost] = await db
      .insert(posts)
      .values({
        userId,
        bodyRaw,
        bodyFormatted,
        firstComment,
        framework,
        geography,
        format,
        niche,
        status: 'draft',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    return NextResponse.json(newPost);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error', details: String(error) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  if (await isRateLimited(userId)) {
    return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Bad Request', details: parsed.error.format() }, { status: 400 });
    }

    const { id, scheduledAt, ...updates } = parsed.data;

    const [existingPost] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, id), eq(posts.userId, userId)))
      .limit(1);

    if (!existingPost) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const updateValues: {
      bodyRaw?: string;
      bodyFormatted?: string;
      firstComment?: string | null;
      framework?: string | null;
      geography?: string | null;
      format?: string | null;
      niche?: string | null;
      status?: 'draft' | 'scheduled' | 'publishing' | 'published' | 'failed';
      scheduledAt?: Date | null;
      updatedAt: Date;
    } = {
      ...updates,
      updatedAt: new Date(),
    };

    if (scheduledAt !== undefined) {
      updateValues.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
    }

    const [updatedPost] = await db
      .update(posts)
      .set(updateValues)
      .where(eq(posts.id, id))
      .returning();

    return NextResponse.json(updatedPost);
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error', details: String(error) }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  if (await isRateLimited(userId)) {
    return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const parsed = deleteSchema.safeParse({ id });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Bad Request', details: parsed.error.format() }, { status: 400 });
    }

    const postId = parsed.data.id;

    const [existingPost] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .limit(1);

    if (!existingPost) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    await db.delete(posts).where(eq(posts.id, postId));

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error', details: String(error) }, { status: 500 });
  }
}
