import { handleProxyRequest } from '@/lib/proxyHelper';

export async function POST(req: Request) {
  return handleProxyRequest(req, 'groq', '/openai/v1/chat/completions', 'POST');
}
