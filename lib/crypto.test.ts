import { describe, it, expect, beforeAll } from 'vitest';
import { encrypt, decrypt } from './crypto';
import crypto from 'crypto';

describe('Crypto Module', () => {
  beforeAll(() => {
    // Setup a temporary key for the unit tests if not present in env
    if (!process.env.MASTER_ENCRYPTION_KEY) {
      process.env.MASTER_ENCRYPTION_KEY = crypto.randomBytes(32).toString('base64');
    }
  });

  it('should successfully roundtrip encrypt and decrypt a string', () => {
    const original = 'Hello, LinkedIn! This is Compose.';
    const encrypted = encrypt(original);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(original);
  });

  it('should generate unique nonces across separate encryptions', () => {
    const text = 'Same text';
    const enc1 = encrypt(text);
    const enc2 = encrypt(text);
    
    const iv1 = enc1.subarray(0, 12);
    const iv2 = enc2.subarray(0, 12);
    
    expect(iv1.equals(iv2)).toBe(false);
  });

  it('should throw an error if the encrypted blob is tampered with', () => {
    const original = 'Secret Token';
    const encrypted = encrypt(original);
    
    const tampered = Buffer.from(encrypted);
    // Tamper with the last byte
    tampered[tampered.length - 1] ^= 0x01;
    
    expect(() => decrypt(tampered)).toThrow();
  });
});
