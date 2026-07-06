import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { posts, users, auditLog } from '@/lib/db/schema';
import { eq, and, sql } from 'drizzle-orm';
import { publishPost } from '@/lib/linkedin/publish';
import { sendMail } from '@/lib/mailer/sendMail';
import { Receiver } from '@upstash/qstash';
import { z } from 'zod';

const bodySchema = z.object({
  postId: z.string().uuid(),
});

// Configure Receiver for QStash signature verification
const currentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
const nextKey = process.env.QSTASH_NEXT_SIGNING_KEY;
const receiver = currentKey && nextKey ? new Receiver({
  currentSigningKey: currentKey,
  nextSigningKey: nextKey,
}) : null;

/**
 * POST /api/jobs/publish
 * Webhook called by QStash to publish a scheduled post.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();

    // 1. Signature Verification (callable by QStash only)
    if (process.env.NODE_ENV !== 'test') {
      if (!receiver) {
        return new Response('QStash signing keys are not configured.', { status: 500 });
      }

      const signature = req.headers.get('upstash-signature');
      if (!signature) {
        return new Response('Missing upstash-signature header.', { status: 401 });
      }

      const isValid = await receiver.verify({
        signature,
        body: rawBody,
      });

      if (!isValid) {
        return new Response('Invalid upstash signature.', { status: 401 });
      }
    }

    // 2. Parse request payload
    let bodyJson: unknown;
    try {
      bodyJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
    }

    const parsedBody = bodySchema.safeParse(bodyJson);
    if (!parsedBody.success) {
      return NextResponse.json({ error: 'Missing or invalid postId.' }, { status: 400 });
    }
    const postId = parsedBody.data.postId;

    // 3. Retrieve post and user details
    const [post] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);

    if (!post) {
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    // 4. Idempotency Check: if post is already in a terminal state (published/failed), stop and return 200
    if (post.status === 'published' || post.status === 'failed') {
      return NextResponse.json({
        status: post.status,
        message: 'Idempotent no-op. Post already reached terminal state.',
      });
    }

    // 5. Trigger LinkedIn publisher
    const result = await publishPost(post.userId, postId);

    if (result.status === 'published') {
      return NextResponse.json({
        status: 'published',
        urn: result.urn,
      });
    }

    // 6. Handle LinkedIn API failures
    const isTransient = result.reason === 'rate_limited' || result.reason === 'unknown';
    
    if (isTransient) {
      // Return 500 so QStash retries this transient failure
      return new Response(
        result.detail || 'Transient LinkedIn API failure. Requesting QStash retry.',
        { status: 500 }
      );
    }

    // Otherwise, it is a terminal failure (auth / validation 4xx). Return 200 to halt retries.
    // Ensure we send a failed email notification EXACTLY ONCE
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, post.userId))
      .limit(1);

    if (user && user.email) {
      // Lookup in auditLog to check if we already emailed a failure notice for this post
      const [existingLog] = await db
        .select()
        .from(auditLog)
        .where(
          and(
            eq(auditLog.userId, post.userId),
            eq(auditLog.action, 'mail_sent_post_failed'),
            sql`${auditLog.meta}->>'postId' = ${postId}`
          )
        )
        .limit(1);

      if (!existingLog) {
        await sendMail({
          userId: post.userId,
          to: user.email,
          template: 'post-failed',
          data: {
            postBody: post.bodyRaw,
            reason: result.detail || 'Terminal publishing error.',
            postId: post.id,
          },
        });

        await db.insert(auditLog).values({
          userId: post.userId,
          action: 'mail_sent_post_failed',
          meta: { postId },
        });
      }
    }

    return NextResponse.json({
      status: 'failed',
      reason: result.reason,
      message: 'Terminal publishing error. Halting further retries.',
    });
  } catch (error: unknown) {
    console.error('Error in publish webhook:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: msg },
      { status: 500 }
    );
  }
}
