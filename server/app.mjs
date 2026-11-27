import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { DEFAULT_DB_PATH, ROOT_DIR, toPlain } from './db.mjs';
import { createOwnerSessionManager } from './auth/ownerSession.mjs';
import { HttpError } from './utils/httpError.mjs';
import { registerSettingsRoutes } from './routes/settings.mjs';
import { registerCategoryRoutes } from './routes/categories.mjs';
import { registerProductRoutes } from './routes/products.mjs';
import { registerSalesRoutes } from './routes/sales.mjs';
import { registerReportRoutes } from './routes/reports.mjs';

export function createApp(db, dbPath = DEFAULT_DB_PATH) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  app.use(express.json({ limit: '4mb' }));

  const ownerSession = createOwnerSessionManager();

  const getSetting = (key, fallback = null) => {
    const row = toPlain(db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key));
    return row?.value ?? fallback;
  };

  registerSettingsRoutes(app, { db, dbPath, getSetting, ownerSession });
  registerCategoryRoutes(app, db, ownerSession);
  registerProductRoutes(app, db, ownerSession);
  registerSalesRoutes(app, db, ownerSession);
  registerReportRoutes(app, db, { getSetting, ownerSession });

  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const status = err instanceof HttpError ? err.status : 500;
    const message = err?.message || 'Error interno del servidor';
    if (status >= 500) {
      console.error('[API ERROR]', err);
    }
    res.status(status).json({ error: message });
  });

  return app;
}
