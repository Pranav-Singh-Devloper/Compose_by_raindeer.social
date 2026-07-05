const clients = new Map<string, { count: number; resetAt: number }>();

/**
 * Basic in-memory rate limiter
 * @param userId - unique identifier for the user
 * @param limit - maximum number of requests allowed in the window
 * @param windowMs - window size in milliseconds (default 1 minute)
 * @returns boolean - true if the user is rate limited, false otherwise
 */
export function isRateLimited(userId: string, limit = 60, windowMs = 60000): boolean {
  const now = Date.now();
  const client = clients.get(userId);

  if (!client || now > client.resetAt) {
    clients.set(userId, { count: 1, resetAt: now + windowMs });
    return false;
  }

  client.count++;
  if (client.count > limit) {
    return true;
  }

  return false;
}
