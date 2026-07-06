import { callLinkedInApi } from './client';

export type PreflightResult =
  | { ok: true; sub: string }
  | { ok: false; reason: 'expired' | 'revoked' | 'network' };

/**
 * Performs a cheap authenticated pre-flight call to LinkedIn to verify token integrity.
 */
export async function checkLinkedInConnection(accessToken: string): Promise<PreflightResult> {
  try {
    const res = await callLinkedInApi(accessToken, '/v2/userinfo', {
      method: 'GET',
    });

    if (res.status === 200) {
      const data = await res.json().catch(() => ({}));
      if (data && data.sub) {
        return { ok: true, sub: data.sub };
      }
    }

    if (res.status === 401) {
      return { ok: false, reason: 'expired' };
    }

    if (res.status === 403) {
      return { ok: false, reason: 'revoked' };
    }

    return { ok: false, reason: 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}
