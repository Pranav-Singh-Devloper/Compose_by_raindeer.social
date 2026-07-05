import { handleProxyRequest } from '@/lib/proxyHelper';

export async function POST(req: Request) {
  return handleProxyRequest(req, 'tavily', '/extract', 'POST');
}
