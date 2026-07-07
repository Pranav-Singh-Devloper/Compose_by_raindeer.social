import '../../scripts/loadEnv';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '../../lib/db/client';
import { users, linkedinConnections } from '../../lib/db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';
import { execSync } from 'child_process';

const oldKey = crypto.randomBytes(32).toString('base64');
const newKey = crypto.randomBytes(32).toString('base64');

// Helper to encrypt with custom key
const ALGORITHM = 'aes-256-gcm';
function encryptWithKey(plain: string, keyBase64: string): Buffer {
  const key = Buffer.from(keyBase64, 'base64');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]);
}

function decryptWithKey(blob: Buffer, keyBase64: string): string {
  const key = Buffer.from(keyBase64, 'base64');
  const iv = blob.subarray(0, 12);
  const tag = blob.subarray(12, 12 + 16);
  const ciphertext = blob.subarray(12 + 16);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

describe('Master Key Rotation Script Integration Test', () => {
  let testUser: typeof users.$inferSelect | null = null;
  const originalAccessToken = 'super-secret-user-access-token';
  const originalRefreshToken = 'super-secret-user-refresh-token';

  beforeAll(async () => {
    // Clear any stale connections from aborted test runs
    await db.delete(linkedinConnections);

    // 1. Create a test user
    const [user] = await db
      .insert(users)
      .values({
        liSub: `test-rotation-${Date.now()}`,
        name: 'Rotation Test User',
        email: 'rotation-test@raindeer.social',
      })
      .returning();
    testUser = user;

    // 2. Insert connection encrypted with the oldKey
    await db.insert(linkedinConnections).values({
      userId: testUser.id,
      personUrn: `urn:li:person:${testUser.liSub}`,
      accessTokenEnc: encryptWithKey(originalAccessToken, oldKey),
      refreshTokenEnc: encryptWithKey(originalRefreshToken, oldKey),
      tokenExpiresAt: new Date(Date.now() + 1000 * 3600),
      scopes: ['w_member_social'],
      updatedAt: new Date(),
    });
  });

  afterAll(async () => {
    if (testUser) {
      await db.delete(users).where(eq(users.id, testUser.id));
    }
  });

  it('should successfully decrypt and re-encrypt all stored connections using rotation script', async () => {
    // Run rotation script via child process execSync
    const cmd = `npx tsx scripts/rotate-master-key.ts --old-key="${oldKey}" --new-key="${newKey}"`;
    const output = execSync(cmd, { encoding: 'utf8' });
    
    expect(output).toContain('Starting master key rotation...');
    expect(output).toContain('Master key rotation completed successfully!');

    // Fetch the updated connection from DB
    const [conn] = await db
      .select()
      .from(linkedinConnections)
      .where(eq(linkedinConnections.userId, testUser!.id))
      .limit(1);

    expect(conn).toBeDefined();

    // Verify decryption with old key fails
    expect(() => decryptWithKey(conn.accessTokenEnc, oldKey)).toThrow();

    // Verify decryption with new key successfully recovers the original plain text
    const decryptedAccess = decryptWithKey(conn.accessTokenEnc, newKey);
    expect(decryptedAccess).toBe(originalAccessToken);

    const decryptedRefresh = conn.refreshTokenEnc ? decryptWithKey(conn.refreshTokenEnc, newKey) : null;
    expect(decryptedRefresh).toBe(originalRefreshToken);
  });
});
