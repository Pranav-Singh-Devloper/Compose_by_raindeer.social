import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { users, linkedinConnections, posts, styleProfiles, auditLog } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. Fetch user profile
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // 2. Fetch LinkedIn Connection (exclude encrypted tokens)
    const [connection] = await db
      .select({
        personUrn: linkedinConnections.personUrn,
        tokenExpiresAt: linkedinConnections.tokenExpiresAt,
        scopes: linkedinConnections.scopes,
        updatedAt: linkedinConnections.updatedAt,
      })
      .from(linkedinConnections)
      .where(eq(linkedinConnections.userId, userId))
      .limit(1);

    // 3. Fetch Posts
    const userPosts = await db.select().from(posts).where(eq(posts.userId, userId));

    // 4. Fetch Style Profile
    const [styleProfile] = await db
      .select()
      .from(styleProfiles)
      .where(eq(styleProfiles.userId, userId))
      .limit(1);

    // 5. Fetch Audit Log
    const userAuditLog = await db.select().from(auditLog).where(eq(auditLog.userId, userId));

    // Compile export payload
    const exportData = {
      exportedAt: new Date().toISOString(),
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        tz: user.tz,
        createdAt: user.createdAt,
      },
      linkedinConnection: connection || null,
      posts: userPosts.map((p) => ({
        id: p.id,
        bodyRaw: p.bodyRaw,
        bodyFormatted: p.bodyFormatted,
        firstComment: p.firstComment,
        framework: p.framework,
        status: p.status,
        scheduledAt: p.scheduledAt,
        publishedAt: p.publishedAt,
        liPostUrn: p.liPostUrn,
        commentFailed: p.commentFailed,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      styleProfile: styleProfile
        ? {
            samples: styleProfile.samples,
            derived: styleProfile.derived,
            updatedAt: styleProfile.updatedAt,
          }
        : null,
      auditLog: userAuditLog.map((log) => ({
        id: log.id,
        action: log.action,
        meta: log.meta,
        createdAt: log.createdAt,
      })),
    };

    return NextResponse.json(exportData, {
      headers: {
        'Content-Disposition': `attachment; filename="compose-export-${userId}.json"`,
        'Content-Type': 'application/json',
      },
    });
  } catch (error: unknown) {
    console.error('Error exporting account data:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', detail: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
