import { Client } from '@upstash/qstash';

function getQStashClient() {
  const token = process.env.QSTASH_TOKEN;
  if (!token) {
    throw new Error('QSTASH_TOKEN environment variable is not set');
  }
  return new Client({
    token,
    baseUrl: process.env.QSTASH_URL,
  });
}

/**
 * Schedules a post publish job with Upstash QStash.
 * Returns the QStash message ID.
 */
export async function schedulePublish(postId: string, at: Date): Promise<string> {
  const client = getQStashClient();
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const url = `${appUrl}/api/jobs/publish`;

  const res = await client.publishJSON({
    url,
    body: { postId },
    retries: 3,
    notBefore: Math.floor(at.getTime() / 1000), // Epoch seconds
  });

  return res.messageId;
}

/**
 * Cancels a scheduled publish job by deleting it from QStash.
 * Handles 404 gracefully (treats as success/already executed).
 */
export async function cancelSchedule(messageId: string): Promise<void> {
  try {
    const client = getQStashClient();
    await client.messages.delete(messageId);
  } catch (err: unknown) {
    // Treat 404 status as success (idempotent cancel)
    const status = err && typeof err === 'object' && 'status' in err ? (err as { status: number }).status : undefined;
    const msg = err instanceof Error ? err.message : String(err);
    if (status === 404 || msg.includes('404')) {
      return;
    }
    throw err;
  }
}
