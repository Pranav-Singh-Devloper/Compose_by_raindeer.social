import { getDBSetting, setDBSetting } from '../vault/vault';

export interface RateLimitSnapshot {
  rpdLimit: number;
  rpdRemaining: number;
  rpdResetMs: number; // Timestamp (Date.now() + reset duration) when daily requests reset
  tpmLimit: number;
  tpmRemaining: number;
  tpmResetMs: number; // Timestamp when token limits reset
  freshness: number;  // Timestamp when this snapshot was captured
}

/**
 * Parses rate limit reset strings like "86.4s" or "2h15m" into milliseconds.
 */
export function parseResetTimeToMs(resetStr: string | null): number {
  if (!resetStr) return 0;
  const lower = resetStr.toLowerCase().trim();
  let seconds = 0;

  const hourMatch = lower.match(/(\d+(?:\.\d+)?)\s*h/);
  const minMatch = lower.match(/(\d+(?:\.\d+)?)\s*m/);
  const secMatch = lower.match(/(\d+(?:\.\d+)?)\s*s/);

  if (hourMatch) seconds += parseFloat(hourMatch[1]) * 3600;
  if (minMatch) seconds += parseFloat(minMatch[1]) * 60;
  if (secMatch) seconds += parseFloat(secMatch[1]);

  if (!hourMatch && !minMatch && !secMatch) {
    const raw = parseFloat(lower);
    if (!isNaN(raw)) {
      seconds = raw;
    }
  }

  return seconds * 1000;
}

/**
 * Parses and updates the daily RPD / TPM limits snapshot in IndexedDB.
 */
export async function updateRateLimitSnapshot(keyId: string, _model: string, headers: Headers): Promise<void> {
  const reqLimit = headers.get('x-ratelimit-limit-requests');
  const reqRemaining = headers.get('x-ratelimit-remaining-requests');
  const reqReset = headers.get('x-ratelimit-reset-requests');

  const tokLimit = headers.get('x-ratelimit-limit-tokens');
  const tokRemaining = headers.get('x-ratelimit-remaining-tokens');
  const tokReset = headers.get('x-ratelimit-reset-tokens');

  if (!reqLimit && !tokLimit) return; // No headers to sniff

  const now = Date.now();

  const snapshot: RateLimitSnapshot = {
    rpdLimit: reqLimit ? parseInt(reqLimit) : 14400,
    rpdRemaining: reqRemaining ? parseInt(reqRemaining) : 14399,
    rpdResetMs: reqReset ? now + parseResetTimeToMs(reqReset) : now,
    tpmLimit: tokLimit ? parseInt(tokLimit) : 40000,
    tpmRemaining: tokRemaining ? parseInt(tokRemaining) : 39999,
    tpmResetMs: tokReset ? now + parseResetTimeToMs(tokReset) : now,
    freshness: now,
  };

  const storeKey = `rateLimit_${keyId}`;
  await setDBSetting(storeKey, snapshot);
}

/**
 * Gets the current daily rate limit snapshot for a key.
 */
export async function getRateLimitSnapshot(keyId: string): Promise<RateLimitSnapshot | null> {
  const storeKey = `rateLimit_${keyId}`;
  return await getDBSetting<RateLimitSnapshot>(storeKey);
}
