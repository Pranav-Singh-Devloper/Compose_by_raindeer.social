import './loadEnv';
import { proxyRatelimit } from '../lib/rateLimit';

async function run() {
  const mockUserId = `test-user-${Date.now()}`;
  console.log(`Firing 31 rapid requests at Upstash proxy rate limiter for key: proxy:${mockUserId}\n`);

  for (let i = 1; i <= 31; i++) {
    const start = Date.now();
    const { success, remaining, reset } = await proxyRatelimit.limit(`proxy:${mockUserId}`);
    const duration = Date.now() - start;
    
    if (success) {
      console.log(`Request #${i}: PASS (Remaining: ${remaining}, Reset in: ${reset}s, time: ${duration}ms)`);
    } else {
      console.log(`Request #${i}: BLOCKED (Status: 429, time: ${duration}ms)`);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
