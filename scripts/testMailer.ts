import './loadEnv';
import { db } from '../lib/db/client';
import { users } from '../lib/db/schema';
import { sendMail } from '../lib/mailer/sendMail';
import { eq } from 'drizzle-orm';

async function main() {
  const args = process.argv.slice(2);
  const targetEmail = args[0];

  if (!targetEmail) {
    console.error('Error: Please specify a target email address.');
    console.log('Usage: pnpm mail:test <email>');
    process.exit(1);
  }

  console.log(`Setting up test mailer environment...`);
  console.log(`Target Email: ${targetEmail}`);

  // Create temporary test user to log audit entries
  const [tempUser] = await db
    .insert(users)
    .values({
      liSub: `temp-mail-test-${Date.now()}`,
      name: 'Mailer Test User',
      email: targetEmail,
      tz: 'UTC',
    })
    .returning();

  try {
    console.log(`1. Sending 'post-failed' test email...`);
    await sendMail({
      userId: tempUser.id,
      to: targetEmail,
      template: 'post-failed',
      data: {
        postBody: 'This is a test post that failed to publish to LinkedIn. #composed #raindeer',
        reason: 'Bad Request: Commentary length exceeded 3000 characters limit.',
        postId: '00000000-0000-0000-0000-000000000000',
      },
    });
    console.log(`Post-failed test email dispatched.`);

    console.log(`2. Sending 'reauth-nudge' test email...`);
    await sendMail({
      userId: tempUser.id,
      to: targetEmail,
      template: 'reauth-nudge',
      data: {
        daysRemaining: 7,
        atRiskCount: 3,
      },
    });
    console.log(`Reauth-nudge test email dispatched.`);

    console.log(`Verification mails sent! Clean up complete.`);
  } catch (err) {
    console.error('Test script encountered an error:', err);
  } finally {
    await db.delete(users).where(eq(users.id, tempUser.id));
    console.log('Temporary test user removed.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
