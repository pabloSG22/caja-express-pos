import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, DEFAULT_DB_PATH, createDailyBackupIfNeeded } from './db.mjs';
import { createApp } from './app.mjs';

export { createApp } from './app.mjs';

const __filename = fileURLToPath(import.meta.url);

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const port = Number(process.env.PORT || 3457);
  const activeDbPath = process.env.POS_DB_PATH || DEFAULT_DB_PATH;
  const db = openDatabase(activeDbPath);

  const backupRes = createDailyBackupIfNeeded(db, activeDbPath);
  if (backupRes.created) {
    console.log(`Respaldo diario automático creado: data/backups/${backupRes.filename}`);
  }

  const app = createApp(db, activeDbPath);
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`Caja Express POS escuchando en http://localhost:${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
