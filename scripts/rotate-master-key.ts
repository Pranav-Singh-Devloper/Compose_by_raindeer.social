import './loadEnv';
import crypto from 'crypto';
import { db } from '../lib/db/client';
import { linkedinConnections } from '../lib/db/schema';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function parseArgs() {
  const args = process.argv.slice(2);
  let oldKey = '';
  let newKey = '';

  for (const arg of args) {
    if (arg.startsWith('--old-key=')) {
      oldKey = arg.split('=')[1];
    } else if (arg.startsWith('--new-key=')) {
      newKey = arg.split('=')[1];
    }
  }

  return { oldKey, newKey };
}

function validateKey(keyBase64: string, name: string): Buffer {
  if (!keyBase64) {
    console.error(`Error: Missing ${name}`);
    process.exit(1);
  }
  try {
    const key = Buffer.from(keyBase64, 'base64');
    if (key.length !== 32) {
      console.error(`Error: ${name} must decode to exactly 32 bytes (256 bits). Found: ${key.length} bytes.`);
      process.exit(1);
    }
    return key;
  } catch (error) {
    console.error(`Error: Failed to parse ${name} as base64:`, error);
    process.exit(1);
  }
}

function decryptWithKey(blob: Buffer, key: Buffer): string {
  if (blob.length < IV_LENGTH + TAG_LENGTH) {
    throw new Error('Ciphertext is too short');
  }
  const iv = blob.subarray(0, IV_LENGTH);
  const tag = blob.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const ciphertext = blob.subarray(IV_LENGTH + TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

function encryptWithKey(plain: string, key: Buffer): Buffer {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const ciphertext = Buffer.concat([
    cipher.update(plain, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]);
}

async function rotateKeys() {
  const { oldKey: oldKeyBase64, newKey: newKeyBase64 } = parseArgs();

  if (!oldKeyBase64 || !newKeyBase64) {
    console.log('Usage: npx tsx scripts/rotate-master-key.ts --old-key="<oldKey>" --new-key="<newKey>"');
    process.exit(1);
  }

  const oldKey = validateKey(oldKeyBase64, '--old-key');
  const newKey = validateKey(newKeyBase64, '--new-key');

  if (oldKeyBase64 === newKeyBase64) {
    console.error('Error: Old key and New key are identical. Rotation aborted.');
    process.exit(1);
  }

  console.log('Starting master key rotation...');

  try {
    // 1. Fetch all connection records
    const connections = await db.select().from(linkedinConnections);
    console.log(`Fetched ${connections.length} LinkedIn connections for rotation.`);

    let rotatedCount = 0;

    for (const conn of connections) {
      console.log(`Processing connection for userId: ${conn.userId}...`);

      // Decrypt with old key
      let decryptedAccess = '';
      try {
        decryptedAccess = decryptWithKey(conn.accessTokenEnc, oldKey);
      } catch (err) {
        throw new Error(`Failed to decrypt accessTokenEnc for user ${conn.userId} with old key. Rotation aborted. Details: ${err instanceof Error ? err.message : String(err)}`);
      }

      let decryptedRefresh: string | null = null;
      if (conn.refreshTokenEnc) {
        try {
          decryptedRefresh = decryptWithKey(conn.refreshTokenEnc, oldKey);
        } catch (err) {
          throw new Error(`Failed to decrypt refreshTokenEnc for user ${conn.userId} with old key. Rotation aborted. Details: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      // Re-encrypt with new key
      const newAccessEnc = encryptWithKey(decryptedAccess, newKey);
      const newRefreshEnc = decryptedRefresh ? encryptWithKey(decryptedRefresh, newKey) : null;

      // Update record
      await db
        .update(linkedinConnections)
        .set({
          accessTokenEnc: newAccessEnc,
          refreshTokenEnc: newRefreshEnc,
          updatedAt: new Date(),
        })
        .where(eq(linkedinConnections.userId, conn.userId));

      rotatedCount++;
    }

    console.log(`Successfully rotated ${rotatedCount} connections.`);
    console.log('🎉 Master key rotation completed successfully!');
  } catch (error) {
    console.error('❌ Critical error during rotation. Rotation failed.');
    console.error(error);
    process.exit(2);
  }
}

// Helpers for eq operator in drizzle
import { eq } from 'drizzle-orm';

rotateKeys();
