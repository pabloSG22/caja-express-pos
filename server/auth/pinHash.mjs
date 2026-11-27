import crypto from 'node:crypto';

export const PIN_HASH_KEY = 'owner_pin_hash';
export const LEGACY_PIN_KEY = 'owner_pin';
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 };

/**
 * Hashes a numeric owner PIN using scrypt and a 16-byte random salt.
 */
export function hashPin(pin) {
  const clean = String(pin ?? '').trim();
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto
    .scryptSync(clean, Buffer.from(saltHex, 'hex'), 64, SCRYPT_OPTS)
    .toString('hex');
  return `scrypt:${saltHex}:${hashHex}`;
}

/**
 * Verifies a PIN candidate against a stored scrypt hash in constant time.
 */
export function verifyPin(pin, storedHash) {
  if (typeof pin !== 'string' || !pin.trim()) return false;
  if (typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const [, saltHex, expectedHex] = parts;
  if (!/^[a-f0-9]{32}$/.test(saltHex) || !/^[a-f0-9]{128}$/.test(expectedHex)) {
    return false;
  }

  try {
    const derived = crypto.scryptSync(pin.trim(), Buffer.from(saltHex, 'hex'), 64, SCRYPT_OPTS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
