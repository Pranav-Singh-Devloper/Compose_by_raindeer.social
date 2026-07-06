import { LINKEDIN_API_VERSION, RESTLI_PROTOCOL_VERSION } from '@/config/linkedin';

/**
 * Thin fetch wrapper for calling the LinkedIn REST API.
 * Injects required headers (Authorization, Version, Protocol) verbatim.
 */
export async function callLinkedInApi(
  accessToken: string,
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = `https://api.linkedin.com${path}`;
  
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${accessToken}`);
  
  // Pin versioning headers
  const version = process.env.LINKEDIN_API_VERSION || LINKEDIN_API_VERSION;
  headers.set('LinkedIn-Version', version);
  headers.set('X-Restli-Protocol-Version', RESTLI_PROTOCOL_VERSION);

  return fetch(url, {
    ...options,
    headers,
  });
}
