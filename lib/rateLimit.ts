import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Initialize Upstash Redis client
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.UPSTASH_REDIS_REST_TOKEN || '',
});

// Create rate limiters
// 1. Post API Rate Limiter: 60 req/min
export const postApiRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(60, '60 s'),
  analytics: true,
  prefix: 'ratelimit:api',
});

// 2. Proxy Rate Limiter: 30 req/min
export const proxyRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, '60 s'),
  analytics: true,
  prefix: 'ratelimit:proxy',
});

// 3. Publish Rate Limiter: 10 req/min
export const publishRatelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '60 s'),
  analytics: true,
  prefix: 'ratelimit:publish',
});

/**
 * Async rate limiter wrapper using Upstash Redis.
 * @param userId - unique identifier for the user
 * @param _limit - maximum number of requests allowed (ignored, handled by Upstash config)
 * @param _windowMs - window size (ignored, handled by Upstash config)
 * @returns boolean - true if the user is rate limited, false otherwise
 */
export async function isRateLimited(userId: string, _limit = 60, _windowMs = 60000): Promise<boolean> {
  // If Upstash Redis env is not set (e.g. testing or local fallback), bypass
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return false;
  }
  
  try {
    const { success } = await postApiRatelimit.limit(userId);
    return !success;
  } catch (error) {
    // Fail open in case of network errors
    console.error('Rate Limiter Upstash Error:', error);
    return false;
  }
}

/**
 * Enforces rate limit for LinkedIn Publishing.
 * Max 10 requests per minute per user.
 */
export async function isPublishRateLimited(userId: string): Promise<boolean> {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return false;
  }
  try {
    const { success } = await publishRatelimit.limit(userId);
    return !success;
  } catch (error) {
    console.error('Publish Rate Limiter Upstash Error:', error);
    return false;
  }
}
