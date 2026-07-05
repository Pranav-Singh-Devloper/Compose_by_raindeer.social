import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { proxyRatelimit } from '@/lib/rateLimit';

const UPSTREAM_HOSTS = {
  groq: 'https://api.groq.com',
  tavily: 'https://api.tavily.com',
} as const;

/**
 * Shared stateless proxy helper with zero-log, SSRF prevention, and rate-limiting.
 */
export async function handleProxyRequest(
  req: Request,
  service: 'groq' | 'tavily',
  path: string,
  method: 'GET' | 'POST' = 'POST'
): Promise<Response> {
  // 1. Session authorization guard
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // 2. Upstash rate limit (30 requests per minute)
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const { success, limit, remaining, reset } = await proxyRatelimit.limit(`proxy:${userId}`);
      if (!success) {
        return NextResponse.json(
          { error: 'Too Many Requests' },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': String(limit),
              'X-RateLimit-Remaining': String(remaining),
              'X-RateLimit-Reset': String(reset),
            },
          }
        );
      }
    } catch {
      // Zero-log: fail open silently if Upstash is unavailable
    }
  }

  // 3. Construct target URL using hardcoded host constants (no SSRF)
  const targetBase = UPSTREAM_HOSTS[service];
  const url = `${targetBase}${path}`;

  // 4. Construct headers to forward verbatim
  const headers = new Headers();
  
  const contentType = req.headers.get('content-type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }

  const authHeader = req.headers.get('authorization');
  if (authHeader) {
    headers.set('Authorization', authHeader);
  }

  const apiKeyHeader = req.headers.get('x-api-key');
  if (apiKeyHeader) {
    headers.set('x-api-key', apiKeyHeader);
  }

  try {
    const fetchOptions: RequestInit & { duplex?: string } = {
      method,
      headers,
    };

    if (method === 'POST') {
      fetchOptions.body = req.body || undefined;
      fetchOptions.duplex = 'half';
    }

    const upstreamRes = await fetch(url, fetchOptions);

    // 5. Forward headers back to client
    const resHeaders = new Headers();
    upstreamRes.headers.forEach((value, key) => {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.startsWith('x-ratelimit-') ||
        lowerKey === 'retry-after' ||
        lowerKey === 'content-type' ||
        lowerKey.startsWith('ratelimit-')
      ) {
        resHeaders.set(key, value);
      }
    });

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: resHeaders,
    });
  } catch {
    // Fail gracefully with status 502
    return NextResponse.json({ error: 'Proxy Connection Failed' }, { status: 502 });
  }
}
