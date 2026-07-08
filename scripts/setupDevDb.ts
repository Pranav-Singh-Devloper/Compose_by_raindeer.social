import './loadEnv';
import { db } from '../lib/db/client';
import { users, posts } from '../lib/db/schema';
import { eq } from 'drizzle-orm';

async function main() {
  console.log('Setting up dev user and posts...');

  const devUserId = '00000000-0000-0000-0000-000000000001';
  const devPostId = '00000000-0000-0000-0000-000000000002';

  // 1. Upsert Dev User
  await db
    .insert(users)
    .values({
      id: devUserId,
      liSub: 'dev-sub',
      name: 'Dev User',
      email: 'dev@raindeer.social',
      tz: 'UTC',
    })
    .onConflictDoUpdate({
      target: users.id,
      set: { name: 'Dev User' },
    });

  // 2. Insert main draft post
  await db
    .insert(posts)
    .values({
      id: devPostId,
      userId: devUserId,
      bodyRaw: 'Building the timing engine for Compose. LinkedIn content studio BYOK!',
      bodyFormatted: 'Building the timing engine for Compose. LinkedIn content studio BYOK!',
      status: 'draft',
      geography: 'US',
      format: 'text',
      niche: 'Tech',
    })
    .onConflictDoUpdate({
      target: posts.id,
      set: { bodyRaw: 'Building the timing engine for Compose. LinkedIn content studio BYOK!' },
    });

  // 3. Delete any old scheduled posts to prevent cluttering
  const oldScheduled = await db.select().from(posts).where(eq(posts.userId, devUserId));
  for (const p of oldScheduled) {
    if (p.id !== devPostId) {
      await db.delete(posts).where(eq(posts.id, p.id));
    }
  }

  // 4. Create scheduled posts to trigger frequency warnings:
  // Post 1: Scheduled 2 hours from now (will trigger <24h spacing warning)
  const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
  await db.insert(posts).values({
    id: '00000000-0000-0000-0000-000000000010',
    userId: devUserId,
    bodyRaw: 'Scheduled post spacing collision trigger',
    bodyFormatted: 'Scheduled post spacing collision trigger',
    status: 'scheduled',
    scheduledAt: twoHoursFromNow,
    qstashMessageId: 'msg-1',
  });

  // Posts 2, 3, 4, 5: Scheduled in the same calendar week (will trigger weekly density warning if scheduled date changes)
  for (let i = 2; i <= 5; i++) {
    const time = new Date(Date.now() + (i * 24 + 4) * 60 * 60 * 1000); // spread across next few days
    await db.insert(posts).values({
      id: `00000000-0000-0000-0000-00000000002${i}`,
      userId: devUserId,
      bodyRaw: `Scheduled post weekly density ${i}`,
      bodyFormatted: `Scheduled post weekly density ${i}`,
      status: 'scheduled',
      scheduledAt: time,
      qstashMessageId: `msg-${i}`,
    });
  }

  console.log('Dev DB setup complete!');
}

main().catch(console.error);
