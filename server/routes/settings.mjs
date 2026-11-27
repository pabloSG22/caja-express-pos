import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getLocalDateParts } from '../db.mjs';
import { hashPin, LEGACY_PIN_KEY, PIN_HASH_KEY, verifyPin } from '../auth/pinHash.mjs';
import { HttpError } from '../utils/httpError.mjs';

export function registerSettingsRoutes(app, { db, dbPath, getSetting, ownerSession }) {
  const pinAttemptState = { failedCount: 0, lockedUntil: 0 };

  function verifyPinWithRateLimit(pin, wrongMsg) {
    const now = Date.now();
    if (now < pinAttemptState.lockedUntil) {
      const secs = Math.max(1, Math.ceil((pinAttemptState.lockedUntil - now) / 1000));
      throw new HttpError(429, `Demasiados intentos fallidos. Espera ${secs} segundos.`);
    }

    const storedHash = getSetting(PIN_HASH_KEY, '');
    if (!verifyPin(pin, storedHash)) {
      pinAttemptState.failedCount += 1;
      if (pinAttemptState.failedCount >= 5) {
        pinAttemptState.lockedUntil = Date.now() + 30_000;
        pinAttemptState.failedCount = 0;
      }
      throw new HttpError(401, wrongMsg);
    }

    pinAttemptState.failedCount = 0;
    pinAttemptState.lockedUntil = 0;
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, today: getLocalDateParts().dateStr });
  });

  app.get('/api/settings/public', (req, res) => {
    const storedHash = getSetting(PIN_HASH_KEY, '');
    const businessName = getSetting('business_name', 'Mi Negocio');
    let backupsCount = 0;
    let lastBackup = null;
    if (dbPath && dbPath !== ':memory:') {
      const backupsDir = path.join(path.dirname(dbPath), 'backups');
      if (fs.existsSync(backupsDir)) {
        const files = fs
          .readdirSync(backupsDir)
          .filter((f) => /^caja-express-\d{4}-\d{2}-\d{2}\.db$/.test(f))
          .sort((a, b) => b.localeCompare(a));
        backupsCount = files.length;
        lastBackup = files[0] || null;
      }
    }
    res.json({
      business_name: businessName,
      has_pin: true,
      default_pin_active: verifyPin('1234', storedHash),
      is_owner: ownerSession.isOwnerSession(req),
      backups_count: backupsCount,
      last_backup: lastBackup,
    });
  });

  app.post('/api/auth/verify-pin', (req, res, next) => {
    try {
      const pin = String(req.body?.pin || '').trim();
      verifyPinWithRateLimit(pin, 'PIN incorrecto');
      ownerSession.createSession(res);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    ownerSession.clearSession(req, res);
    res.json({ ok: true });
  });

  app.post('/api/settings/business', ownerSession.requireOwner, (req, res, next) => {
    try {
      const name = String(req.body?.business_name || '').trim();
      if (!name) throw new HttpError(400, 'El nombre del negocio no puede estar vacío');
      db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('business_name', ?)").run(
        name.slice(0, 60)
      );
      res.json({ ok: true, business_name: name.slice(0, 60) });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/settings/pin', ownerSession.requireOwner, (req, res, next) => {
    try {
      const currentPin = String(req.body?.current_pin || '').trim();
      const newPin = String(req.body?.new_pin || '').trim();
      verifyPinWithRateLimit(currentPin, 'El PIN actual es incorrecto');
      if (!/^\d{4,6}$/.test(newPin)) {
        throw new HttpError(400, 'El nuevo PIN debe tener entre 4 y 6 números');
      }
      db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run(
        PIN_HASH_KEY,
        hashPin(newPin)
      );
      db.prepare('DELETE FROM app_settings WHERE key = ?').run(LEGACY_PIN_KEY);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/backup/db', ownerSession.requireOwner, (_req, res, next) => {
    try {
      const today = getLocalDateParts().dateStr;
      const tempBackup = path.join(
        os.tmpdir(),
        `caja-express-backup-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
      );
      db.exec('PRAGMA wal_checkpoint(PASSIVE);');
      db.exec(`VACUUM INTO '${tempBackup.replace(/'/g, "''")}'`);
      res.download(tempBackup, `respaldo-caja-express-${today}.db`, (err) => {
        fs.unlink(tempBackup, () => {});
        if (err && !res.headersSent) next(err);
      });
    } catch (err) {
      next(err);
    }
  });
}
