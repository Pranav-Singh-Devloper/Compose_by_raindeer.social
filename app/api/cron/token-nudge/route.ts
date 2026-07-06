import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { users, posts, linkedinConnections, auditLog } from '@/lib/db/schema';
import { eq, and, gt, lt, sql } from 'drizzle-orm';
import { sendMail } from '@/lib/mailer/sendMail';

/**
 * GET /api/cron/token-nudge
 * Daily Vercel Cron handler to alert users whose LinkedIn tokens are close to expiration.
 */
export async function GET(req: Request) {
  try {
    // 1. Authorize Cron trigger via Bearer Token
    const authHeader = req.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret) {
      return NextResponse.json({ error: 'CRON_SECRET environment variable is not configured.' }, { status: 500 });
    }

    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    const tenDaysFromNow = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

    // 2. Fetch users with scheduled posts and expiring connections
    const atRiskConnections = await db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        tokenExpiresAt: linkedinConnections.tokenExpiresAt,
      })
      .from(linkedinConnections)
      .innerJoin(users, eq(users.id, linkedinConnections.userId))
      .innerJoin(posts, eq(posts.userId, users.id))
      .where(
        and(
          eq(posts.status, 'scheduled'),
          gt(linkedinConnections.tokenExpiresAt, now),
          lt(linkedinConnections.tokenExpiresAt, tenDaysFromNow)
        )
      );

    // Deduplicate by userId
    const uniqueUsersMap = new Map<string, typeof atRiskConnections[0]>();
    for (const conn of atRiskConnections) {
      uniqueUsersMap.set(conn.userId, conn);
    }
    const uniqueUsers = Array.from(uniqueUsersMap.values());

    const results = {
      usersEvaluated: uniqueUsers.length,
      nudgesSent: 0,
      skippedDeduplicated: 0,
    };

    // 3. Process nudges
    for (const user of uniqueUsers) {
      if (!user.email) continue;

      // Deduplicate: Max 1 email nudge per 7 days
      const [lastNudge] = await db
        .select()
        .from(auditLog)
        .where(
          and(
            eq(auditLog.userId, user.userId),
            eq(auditLog.action, 'mail_sent_reauth_nudge'),
            gt(auditLog.createdAt, sql<string>`now() - interval '7 days'`)
          )
        )
        .limit(1);

      if (lastNudge) {
        results.skippedDeduplicated++;
        continue;
      }

      // Calculate days remaining and count at-risk posts
      const diffMs = new Date(user.tokenExpiresAt).getTime() - Date.now();
      const daysRemaining = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(posts)
        .where(and(eq(posts.userId, user.userId), eq(posts.status, 'scheduled')));
      const atRiskCount = countRow?.count || 1;

      // Send email nudge
      await sendMail({
        userId: user.userId,
        to: user.email,
        template: 'reauth-nudge',
        data: {
          daysRemaining,
          atRiskCount,
        },
      });

      // Log dispatch to auditLog
      await db.insert(auditLog).values({
        userId: user.userId,
        action: 'mail_sent_reauth_nudge',
        meta: { daysRemaining, atRiskCount },
      });

      results.nudgesSent++;
    }

    return NextResponse.json({ success: true, results });
  } catch (error: unknown) {
    console.error('Error in token-nudge cron route:', error);
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: msg },
      { status: 500 }
    );
  }
}
