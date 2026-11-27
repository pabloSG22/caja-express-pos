import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import ExcelJS from 'exceljs';
import { openDatabase } from '../server/db.mjs';
import { createApp } from '../server/app.mjs';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'caja-express-appsec-test-'));
const tempDbPath = path.join(tempDir, 'test.db');
const db = openDatabase(tempDbPath);
const app = createApp(db, tempDbPath);

const server = await new Promise((resolve) => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});

const baseUrl = `http://127.0.0.1:${server.address().port}`;
let ownerCookie = '';

async function rawReq(endpoint, options = {}) {
  const { auth = false, headers: customHeaders = {}, ...rest } = options;
  const headers = { ...customHeaders };
  if (auth && ownerCookie) {
    headers.Cookie = ownerCookie;
  }
  return fetch(`${baseUrl}${endpoint}`, { headers, ...rest });
}

async function jsonReq(endpoint, options = {}) {
  const { headers: customHeaders = {}, ...rest } = options;
  const res = await rawReq(endpoint, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...customHeaders },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { status: res.status, data, headers: res.headers };
}

try {
  // 1. Cabeceras de seguridad HTTP + salud + BD limpia (sin PIN en texto plano)
  const healthRes = await jsonReq('/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.data.ok, true);
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.equal(healthRes.headers.get('referrer-policy'), 'no-referrer');

  const set1 = await jsonReq('/api/settings/public');
  assert.equal(set1.status, 200);
  assert.equal(set1.data.business_name, 'Mi Negocio');
  assert.equal(set1.data.default_pin_active, true);
  assert.equal(set1.data.is_owner, false);

  const settingsRows = db.prepare('SELECT key, value FROM app_settings').all();
  const pinHashRow = settingsRows.find((r) => r.key === 'owner_pin_hash');
  assert.ok(pinHashRow && pinHashRow.value.startsWith('scrypt:'), 'PIN debe guardarse hasheado con scrypt:');
  assert.equal(
    settingsRows.some((r) => r.key === 'owner_pin' || r.value === '1234'),
    false,
    'No debe existir PIN en texto plano en SQLite'
  );

  // 2. Migración automática de BD legada con owner_pin en texto plano
  const legacyPath = path.join(tempDir, 'legacy.db');
  const rawLegacy = new DatabaseSync(legacyPath);
  rawLegacy.exec('CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);');
  rawLegacy.exec("INSERT INTO app_settings (key, value) VALUES ('owner_pin', '4321');");
  rawLegacy.close();
  const migratedDb = openDatabase(legacyPath);
  const migratedRows = migratedDb.prepare('SELECT key, value FROM app_settings').all();
  assert.equal(migratedRows.some((r) => r.key === 'owner_pin'), false);
  assert.ok(
    migratedRows.find((r) => r.key === 'owner_pin_hash')?.value.startsWith('scrypt:')
  );
  migratedDb.close();

  // 3. Rutas administrativas bloqueadas (401) sin sesión de Dueño
  for (const [method, url, body] of [
    ['GET', '/api/backup/db'],
    ['POST', '/api/settings/business', JSON.stringify({ business_name: 'Hack' })],
    ['POST', '/api/settings/pin', JSON.stringify({ current_pin: '1234', new_pin: '9999' })],
    ['POST', '/api/categories', JSON.stringify({ name: 'SinPermiso' })],
    ['POST', '/api/products', JSON.stringify({ category_id: 1, name: 'X', sale_price: 1000 })],
    ['POST', '/api/products/round-prices', JSON.stringify({ step: 100 })],
    ['POST', '/api/sales/1/void'],
    ['GET', '/api/dashboard/overview'],
    ['GET', '/api/reports/summary'],
    ['GET', '/api/export/report'],
    ['GET', '/api/export/catalog'],
  ]) {
    const r = await rawReq(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body,
    });
    assert.equal(r.status, 401, `${method} ${url} debe devolver 401 sin cookie de Dueño`);
  }

  // 4. Inicio de sesión con verify-pin (emite cookie HttpOnly; SameSite=Strict) + cambio de PIN
  const loginRes = await jsonReq('/api/auth/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin: '1234' }),
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /^caja_owner_session=[a-f0-9]{64};/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  ownerCookie = setCookie.split(';')[0];

  const bizUpd = await jsonReq('/api/settings/business', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ business_name: 'Tienda Don Pepe' }),
  });
  assert.equal(bizUpd.status, 200);
  assert.equal(bizUpd.data.business_name, 'Tienda Don Pepe');

  assert.equal(
    (
      await jsonReq('/api/settings/pin', {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ current_pin: '1234', new_pin: '5678' }),
      })
    ).status,
    200
  );

  // Confirmar que tampoco '5678' quedó en texto plano en SQLite
  for (const row of db.prepare('SELECT key, value FROM app_settings').all()) {
    assert.ok(!String(row.value).includes('5678'));
    assert.ok(!String(row.value).includes('1234'));
  }

  // 5. Logout revoca la cookie y vuelve a bloquear rutas admin con 401
  const logoutRes = await jsonReq('/api/auth/logout', { method: 'POST', auth: true });
  assert.equal(logoutRes.status, 200);
  assert.match(logoutRes.headers.get('set-cookie') || '', /Max-Age=0/i);
  assert.equal((await jsonReq('/api/dashboard/overview', { auth: true })).status, 401);

  // Volver a autenticar con nuevo PIN 5678
  const login2 = await jsonReq('/api/auth/verify-pin', {
    method: 'POST',
    body: JSON.stringify({ pin: '5678' }),
  });
  assert.equal(login2.status, 200);
  ownerCookie = (login2.headers.get('set-cookie') || '').split(';')[0];

  // 6. CRUD catálogo (como Dueño) + neutralización Excel Formula Injection + escáner NETUM
  const newCat = await jsonReq('/api/categories', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ name: 'Lácteos' }),
  });
  assert.equal(newCat.status, 201);

  const formulaProd = await jsonReq('/api/products', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({
      category_id: newCat.data.id,
      name: '=SUM(A1)',
      barcode: '7701999000111',
      cost_price: 2200,
      sale_price: 3930,
    }),
  });
  assert.equal(formulaProd.status, 201);

  const roundRes = await jsonReq('/api/products/round-prices', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({ category_id: newCat.data.id, step: 50 }),
  });
  assert.equal(roundRes.status, 200);
  assert.equal(roundRes.data.updated_count, 1);

  const scanHit = await jsonReq('/api/scan?code=7701999000111');
  assert.equal(scanHit.status, 200);
  assert.equal(scanHit.data.matchType, 'product');
  assert.equal(scanHit.data.product.sale_price, 3950);

  // 7. Integridad de precios en ventas:
  // Un cajero sin sesión de Dueño NO puede bajar unit_price de un producto de catálogo
  const forgedCashierSale = await jsonReq('/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      items: [
        {
          product_id: formulaProd.data.id,
          product_name: '=SUM(A1)',
          quantity: 1,
          unit_cost: 0,
          unit_price: 1, // intento de manipulación de precio
        },
      ],
      amount_paid: 5000,
      payment_method: 'Efectivo',
      rounding_step: 0,
    }),
  });
  assert.equal(forgedCashierSale.status, 201);
  assert.equal(forgedCashierSale.data.total_amount, 3950, 'Debe cobrar el precio oficial de BD ($3.950)');
  assert.equal(forgedCashierSale.data.change_given, 1050);

  // Un Dueño autenticado SÍ puede sobrescribir unit_price en catálogo si hace descuento
  const ownerOverrideSale = await jsonReq('/api/sales', {
    method: 'POST',
    auth: true,
    body: JSON.stringify({
      items: [
        {
          product_id: formulaProd.data.id,
          product_name: '=SUM(A1)',
          quantity: 1,
          unit_cost: 2200,
          unit_price: 3500,
        },
      ],
      amount_paid: 3500,
      payment_method: 'Efectivo',
      rounding_step: 0,
    }),
  });
  assert.equal(ownerOverrideSale.status, 201);
  assert.equal(ownerOverrideSale.data.total_amount, 3500);

  // Cobro Rápido en Caja (product_id: null) sigue aceptando monto libre + redondeo $50
  const quickSale = await jsonReq('/api/sales', {
    method: 'POST',
    body: JSON.stringify({
      items: [{ product_id: null, product_name: 'Pan y café', quantity: 1, unit_cost: 0, unit_price: 8930 }],
      amount_paid: 10000,
      payment_method: 'Efectivo',
      rounding_step: 50,
    }),
  });
  assert.equal(quickSale.status, 201);
  assert.equal(quickSale.data.total_amount, 8950);

  const voidRes = await jsonReq(`/api/sales/${ownerOverrideSale.data.id}/void`, {
    method: 'POST',
    auth: true,
  });
  assert.equal(voidRes.status, 200);
  assert.equal(voidRes.data.sale.voided, 1);

  // 8. Validación estricta de fechas y sanitización de cabeceras + Excel Formula Injection
  const badExportDate = await rawReq(
    `/api/export/report?from=${encodeURIComponent('2026-01-01"\r\nX-Injected: yes')}`,
    { auth: true }
  );
  assert.equal(badExportDate.status, 400);
  assert.equal(badExportDate.headers.get('x-injected'), null);

  const expCatalog = await rawReq('/api/export/catalog', { auth: true });
  assert.equal(expCatalog.status, 200);
  const catWb = new ExcelJS.Workbook();
  await catWb.xlsx.load(Buffer.from(await expCatalog.arrayBuffer()));
  const catSheet = catWb.getWorksheet('Lista de Precios');
  const productCells = [];
  catSheet.eachRow((row) => productCells.push(row.getCell(2).value));
  assert.ok(productCells.includes("'=SUM(A1)"), 'Fórmula =SUM(A1) debe quedar neutralizada con comilla simple');

  const expReport = await rawReq('/api/export/report', { auth: true });
  assert.equal(expReport.status, 200);
  const repWb = new ExcelJS.Workbook();
  await repWb.xlsx.load(Buffer.from(await expReport.arrayBuffer()));
  const repProdSheet = repWb.getWorksheet('Productos Vendidos');
  const repProdNames = [];
  repProdSheet.eachRow((row) => repProdNames.push(row.getCell(2).value));
  assert.ok(repProdNames.includes("'=SUM(A1)"));

  // 9. Rate-limit compartido (429) entre verify-pin y /api/settings/pin
  for (let i = 0; i < 3; i += 1) {
    assert.equal(
      (await jsonReq('/api/auth/verify-pin', { method: 'POST', body: JSON.stringify({ pin: '0000' }) })).status,
      401
    );
  }
  for (let i = 0; i < 2; i += 1) {
    assert.equal(
      (
        await jsonReq('/api/settings/pin', {
          method: 'POST',
          auth: true,
          body: JSON.stringify({ current_pin: '0000', new_pin: '9999' }),
        })
      ).status,
      401
    );
  }
  assert.equal(
    (
      await jsonReq('/api/settings/pin', {
        method: 'POST',
        auth: true,
        body: JSON.stringify({ current_pin: '5678', new_pin: '9999' }),
      })
    ).status,
    429
  );
  assert.equal(
    (await jsonReq('/api/auth/verify-pin', { method: 'POST', body: JSON.stringify({ pin: '5678' }) })).status,
    429
  );

  console.log('PORTFOLIO APPSEC & E2E TESTS PASSED (9/9 suites OK)');
} finally {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
}
