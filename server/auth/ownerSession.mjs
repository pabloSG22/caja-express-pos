import crypto from 'node:crypto';

export const COOKIE_NAME = 'caja_owner_session';
const DEFAULT_TTL_MS = 8 * 60 * 60 * 1000;

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

/**
 * Creates an in-memory owner session manager backed by random 256-bit HttpOnly cookies.
 */
export function createOwnerSessionManager({ ttlMs = DEFAULT_TTL_MS } = {}) {
  const sessions = new Map();
  const maxAgeSec = Math.max(1, Math.floor(ttlMs / 1000));

  function pruneExpired(now = Date.now()) {
    for (const [token, expiresAt] of sessions.entries()) {
      if (expiresAt <= now) {
        sessions.delete(token);
      }
    }
  }

  function getTokenFromRequest(req) {
    const cookies = parseCookies(req?.headers?.cookie);
    const token = cookies[COOKIE_NAME];
    return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : null;
  }

  function isOwnerSession(req) {
    const token = getTokenFromRequest(req);
    if (!token) return false;
    const now = Date.now();
    const expiresAt = sessions.get(token);
    if (!expiresAt) return false;
    if (expiresAt <= now) {
      sessions.delete(token);
      return false;
    }
    return true;
  }

  function createSession(res) {
    pruneExpired();
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + ttlMs);
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`
    );
    return token;
  }

  function clearSession(req, res) {
    const token = getTokenFromRequest(req);
    if (token) {
      sessions.delete(token);
    }
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`
    );
  }

  function requireOwner(req, res, next) {
    if (!isOwnerSession(req)) {
      return res.status(401).json({
        error: 'Acceso restringido. Inicia sesión en Modo Dueño con tu PIN.',
      });
    }
    return next();
  }

  return {
    createSession,
    isOwnerSession,
    clearSession,
    requireOwner,
  };
}
