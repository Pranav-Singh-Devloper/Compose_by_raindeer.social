import { handleProxyRequest } from '@/lib/proxyHelper';

export async function GET(req: Request) {
  return handleProxyRequest(req, 'groq', '/openai/v1/models', 'GET');
}
