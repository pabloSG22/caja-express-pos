import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { hashPin, LEGACY_PIN_KEY, PIN_HASH_KEY } from './auth/pinHash.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DEFAULT_DB_PATH = path.join(ROOT_DIR, 'data', 'caja-express.db');

export function getLocalDateParts(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  const dateStr = `${y}-${m}-${d}`;
  return {
    dateStr,
    isoLocal: `${dateStr}T${hh}:${mm}:${ss}`,
  };
}

export function toPlain(row) {
  return row ? { ...row } : null;
}

export function toPlainList(rows) {
  return Array.isArray(rows) ? rows.map((r) => ({ ...r })) : [];
}

export function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}

export function openDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  initSchema(db);
  return db;
}

export function initSchema(db) {
  const { isoLocal } = getLocalDateParts();

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO app_settings (key, value) VALUES ('business_name', 'Mi Negocio');

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#0071E3',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      barcode TEXT,
      cost_price INTEGER NOT NULL DEFAULT 0,
      sale_price INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      total_amount INTEGER NOT NULL,
      raw_total INTEGER NOT NULL DEFAULT 0,
      rounding_adjustment INTEGER NOT NULL DEFAULT 0,
      total_cost INTEGER NOT NULL DEFAULT 0,
      total_profit INTEGER NOT NULL DEFAULT 0,
      amount_paid INTEGER NOT NULL,
      change_given INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Efectivo',
      notes TEXT NOT NULL DEFAULT '',
      voided INTEGER NOT NULL DEFAULT 0,
      voided_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id),
      product_name TEXT NOT NULL,
      category_name TEXT NOT NULL DEFAULT '',
      scanned_code TEXT,
      quantity INTEGER NOT NULL,
      unit_cost INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      cost_total INTEGER NOT NULL,
      profit_total INTEGER NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_products_barcode_active
      ON products(barcode)
      WHERE barcode IS NOT NULL AND barcode <> '' AND active = 1;

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(sale_date, voided);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale ON sale_items(sale_id);
  `);

  const hashRow = toPlain(
    db.prepare('SELECT value FROM app_settings WHERE key = ?').get(PIN_HASH_KEY)
  );
  const legacyRow = toPlain(
    db.prepare('SELECT value FROM app_settings WHERE key = ?').get(LEGACY_PIN_KEY)
  );

  if (!hashRow?.value) {
    const initialPin =
      legacyRow?.value && /^\d{4,6}$/.test(String(legacyRow.value).trim())
        ? String(legacyRow.value).trim()
        : '1234';
    db.prepare('INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)').run(
      PIN_HASH_KEY,
      hashPin(initialPin)
    );
  }
  if (legacyRow) {
    db.prepare('DELETE FROM app_settings WHERE key = ?').run(LEGACY_PIN_KEY);
  }

  const catCnt = toPlain(db.prepare('SELECT COUNT(*) AS cnt FROM categories').get());
  if (!catCnt || catCnt.cnt === 0) {
    db.prepare(`
      INSERT INTO categories (name, color, sort_order, created_at)
      VALUES ('General', '#0071E3', 1, ?)
    `).run(isoLocal);
  }
}

export function createDailyBackupIfNeeded(db, dbPath = DEFAULT_DB_PATH, keepDays = 14) {
  if (!dbPath || dbPath === ':memory:') {
    return { created: false, filename: null, totalBackups: 0 };
  }

  const backupsDir = path.join(path.dirname(dbPath), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  const { dateStr } = getLocalDateParts();
  const filename = `caja-express-${dateStr}.db`;
  const targetPath = path.join(backupsDir, filename);
  let created = false;

  if (!fs.existsSync(targetPath)) {
    db.exec('PRAGMA wal_checkpoint(PASSIVE);');
    db.exec(`VACUUM INTO '${targetPath.replace(/'/g, "''")}'`);
    created = true;
  }

  const files = fs
    .readdirSync(backupsDir)
    .filter((f) => /^caja-express-\d{4}-\d{2}-\d{2}\.db$/.test(f))
    .sort((a, b) => b.localeCompare(a));

  for (const oldFile of files.slice(keepDays)) {
    try {
      fs.unlinkSync(path.join(backupsDir, oldFile));
    } catch {
      // ignore
    }
  }

  return {
    created,
    filename,
    totalBackups: Math.min(files.length, keepDays),
  };
}
