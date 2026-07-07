import { db } from '@/lib/db/client';
import { posts, linkedinConnections, auditLog } from '@/lib/db/schema';
import { eq, and, or } from 'drizzle-orm';
import { decrypt } from '@/lib/crypto';
import { checkLinkedInConnection } from './preflight';
import { escapeLtf } from './ltf';
import { callLinkedInApi } from './client';

export type PublishResult =
  | { status: 'published'; urn: string; commentFailed: boolean }
  | { status: 'failed'; reason: 'auth' | 'rate_limited' | 'linkedin_4xx' | 'unknown'; detail?: string };

/**
 * Publishes a post to LinkedIn with atomic status transition (idempotency guard),
 * preflight check, and auto-comment execution.
 */
export async function publishPost(userId: string, postId: string): Promise<PublishResult> {
  // 1. Atomic Status Transition (idempotency guard)
  const [postToPublish] = await db
    .update(posts)
    .set({ status: 'publishing', updatedAt: new Date() })
    .where(
      and(
        eq(posts.id, postId),
        eq(posts.userId, userId),
        or(eq(posts.status, 'draft'), eq(posts.status, 'failed'), eq(posts.status, 'scheduled'))
      )
    )
    .returning();

  if (!postToPublish) {
    // If transition failed, fetch current state to return terminal status or handle active publishes
    const [currentPost] = await db
      .select()
      .from(posts)
      .where(and(eq(posts.id, postId), eq(posts.userId, userId)))
      .limit(1);

    if (!currentPost) {
      return { status: 'failed', reason: 'unknown', detail: 'Post not found.' };
    }

    if (currentPost.status === 'published') {
      return {
        status: 'published',
        urn: currentPost.liPostUrn || '',
        commentFailed: currentPost.commentFailed || false,
      };
    }

    if (currentPost.status === 'publishing') {
      return { status: 'failed', reason: 'unknown', detail: 'Publish already in progress.' };
    }

    return {
      status: 'failed',
      reason: (currentPost.failReason || 'unknown') as 'auth' | 'rate_limited' | 'linkedin_4xx' | 'unknown',
      detail: currentPost.failDetail || undefined,
    };
  }

  // 2. Fetch connection details
  const [connection] = await db
    .select()
    .from(linkedinConnections)
    .where(eq(linkedinConnections.userId, userId))
    .limit(1);

  if (!connection) {
    await db
      .update(posts)
      .set({ status: 'failed', failReason: 'auth', failDetail: 'LinkedIn account connection not found.', updatedAt: new Date() })
      .where(eq(posts.id, postId));
    return { status: 'failed', reason: 'auth', detail: 'LinkedIn account connection not found.' };
  }

  // 3. Decrypt token in local call scope only (never logged)
  let accessToken: string;
  try {
    accessToken = decrypt(connection.accessTokenEnc);
  } catch {
    await db
      .update(posts)
      .set({ status: 'failed', failReason: 'auth', failDetail: 'Failed to decrypt access token.', updatedAt: new Date() })
      .where(eq(posts.id, postId));
    return { status: 'failed', reason: 'auth', detail: 'Failed to decrypt access token.' };
  }

  // 4. Preflight token check
  const preflight = await checkLinkedInConnection(accessToken);
  if (!preflight.ok) {
    const isAuthError = preflight.reason === 'expired' || preflight.reason === 'revoked';
    await db
      .update(posts)
      .set({
        status: 'failed',
        failReason: isAuthError ? 'auth' : 'unknown',
        failDetail: `Preflight authentication check failed: ${preflight.reason}`,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));
    return {
      status: 'failed',
      reason: isAuthError ? 'auth' : 'unknown',
      detail: `Preflight authentication check failed: ${preflight.reason}`,
    };
  }

  const authorUrn = connection.personUrn;

  // 5. Send POST /rest/posts
  try {
    const ltfCommentary = escapeLtf(postToPublish.bodyFormatted || '');
    const publishBody = {
      author: authorUrn,
      commentary: ltfCommentary,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      lifecycleState: 'PUBLISHED',
      isReshareDisabledByAuthor: false,
    };

    const res = await callLinkedInApi(accessToken, '/rest/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(publishBody),
    });

    if (res.status === 201 || res.status === 200) {
      // Success! Extract URN
      let liPostUrn = res.headers.get('x-restli-id') || '';
      
      // Fallback URN parsing from response body
      if (!liPostUrn) {
        try {
          const bodyJson = await res.json().catch(() => ({}));
          liPostUrn = bodyJson.id || bodyJson.urn || '';
        } catch {
          // ignore parsing error
        }
      }

      if (!liPostUrn) {
        // Fallback placeholder
        liPostUrn = `urn:li:share:${Date.now()}`;
      }

      // Handle comment publishing (if set)
      let commentFailed = false;
      if (postToPublish.firstComment) {
        try {
          const commentBody = {
            actor: authorUrn,
            message: {
              text: escapeLtf(postToPublish.firstComment),
            },
          };
          const commentRes = await callLinkedInApi(
            accessToken,
            `/rest/socialActions/${encodeURIComponent(liPostUrn)}/comments`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(commentBody),
            }
          );
          if (commentRes.status !== 201 && commentRes.status !== 200) {
            commentFailed = true;
          }
        } catch {
          commentFailed = true;
        }
      }

      // Update post in DB
      await db
        .update(posts)
        .set({
          status: 'published',
          publishedAt: new Date(),
          liPostUrn,
          failReason: null,
          failDetail: null,
          commentFailed,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, postId));

      // Insert audit log
      await db.insert(auditLog).values({
        userId,
        action: 'publish_post',
        meta: { postId, liPostUrn, commentFailed },
      });

      return { status: 'published', urn: liPostUrn, commentFailed };
    }

    // Handle failure
    const status = res.status;
    let failReason: 'auth' | 'rate_limited' | 'linkedin_4xx' | 'unknown' = 'unknown';
    let failDetail = `LinkedIn API error (Status: ${status})`;

    try {
      const errorData = await res.json().catch(() => null);
      if (errorData) {
        failDetail = errorData.message || JSON.stringify(errorData);
      }
    } catch {
      // ignore
    }

    if (status === 401 || status === 403) {
      failReason = 'auth';
    } else if (status === 429) {
      failReason = 'rate_limited';
    } else if (status >= 400 && status < 500) {
      failReason = 'linkedin_4xx';
    }

    await db
      .update(posts)
      .set({
        status: 'failed',
        failReason,
        failDetail,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));

    return { status: 'failed', reason: failReason, detail: failDetail };
  } catch (err: unknown) {
    await db
      .update(posts)
      .set({
        status: 'failed',
        failReason: 'unknown',
        failDetail: String(err),
        updatedAt: new Date(),
      })
      .where(eq(posts.id, postId));
    return { status: 'failed', reason: 'unknown', detail: String(err) };
  }
}
