import { getLocalDateParts, toPlain, toPlainList, withTransaction } from '../db.mjs';
import { extractScanCandidates, normalizeScannedCode } from '../barcodeUtils.mjs';
import {
  assertBarcodeAvailable,
  getProductById,
  listActiveProducts,
} from '../services/productQueries.mjs';
import { HttpError } from '../utils/httpError.mjs';

export function registerProductRoutes(app, db, ownerSession) {
  app.get('/api/products', (req, res) => {
    const categoryId = req.query.category_id ? Number(req.query.category_id) : null;
    const search = String(req.query.search || '').trim().toLowerCase();

    let rows = listActiveProducts(db);
    if (categoryId) rows = rows.filter((p) => p.category_id === categoryId);
    if (search) {
      rows = rows.filter((p) =>
        `${p.name} ${p.category_name} ${p.barcode || ''}`.toLowerCase().includes(search)
      );
    }

    if (req.query.page !== undefined || req.query.limit !== undefined) {
      const limit = Math.min(200, Math.max(1, Math.floor(Number(req.query.limit) || 25)));
      const total = rows.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const page = Math.min(totalPages, Math.max(1, Math.floor(Number(req.query.page) || 1)));
      const start = (page - 1) * limit;
      return res.json({
        items: rows.slice(start, start + limit),
        pagination: { page, limit, total, total_pages: totalPages },
      });
    }

    res.json(rows);
  });

  app.post('/api/products', ownerSession.requireOwner, (req, res, next) => {
    try {
      const categoryId = Number(req.body?.category_id);
      const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
      if (!cat) throw new HttpError(400, 'Debes elegir una categoría válida');

      const name = String(req.body?.name || '').trim();
      if (!name) throw new HttpError(400, 'El nombre del producto es obligatorio');

      const barcode = req.body?.barcode ? normalizeScannedCode(req.body.barcode) || null : null;
      assertBarcodeAvailable(db, barcode);

      const costPrice = Math.max(0, Math.round(Number(req.body?.cost_price) || 0));
      const salePrice = Math.max(0, Math.round(Number(req.body?.sale_price) || 0));
      const { isoLocal } = getLocalDateParts();

      const info = db
        .prepare(`
          INSERT INTO products (category_id, name, barcode, cost_price, sale_price, active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, 1, ?, ?)
        `)
        .run(categoryId, name, barcode, costPrice, salePrice, isoLocal, isoLocal);

      res.status(201).json(getProductById(db, Number(info.lastInsertRowid)));
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/products/:id', ownerSession.requireOwner, (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const current = toPlain(db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(id));
      if (!current) throw new HttpError(404, 'Producto no encontrado');

      const categoryId = req.body?.category_id != null ? Number(req.body.category_id) : current.category_id;
      const name = req.body?.name != null ? String(req.body.name).trim() : current.name;
      if (!name) throw new HttpError(400, 'El nombre no puede estar vacío');

      const barcode =
        req.body?.barcode !== undefined
          ? req.body.barcode
            ? normalizeScannedCode(req.body.barcode) || null
            : null
          : current.barcode;
      assertBarcodeAvailable(db, barcode, id);

      const costPrice =
        req.body?.cost_price !== undefined ? Math.max(0, Math.round(Number(req.body.cost_price) || 0)) : current.cost_price;
      const salePrice =
        req.body?.sale_price !== undefined ? Math.max(0, Math.round(Number(req.body.sale_price) || 0)) : current.sale_price;
      const { isoLocal } = getLocalDateParts();

      db.prepare(`
        UPDATE products
        SET category_id = ?, name = ?, barcode = ?, cost_price = ?, sale_price = ?, updated_at = ?
        WHERE id = ?
      `).run(categoryId, name, barcode, costPrice, salePrice, isoLocal, id);

      res.json(getProductById(db, id));
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/products/:id', ownerSession.requireOwner, (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const current = toPlain(db.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(id));
      if (!current) throw new HttpError(404, 'Producto no encontrado');

      const used = toPlain(db.prepare('SELECT COUNT(*) AS cnt FROM sale_items WHERE product_id = ?').get(id));
      if ((used?.cnt || 0) > 0) {
        db.prepare('UPDATE products SET active = 0, barcode = NULL, updated_at = ? WHERE id = ?').run(
          getLocalDateParts().isoLocal,
          id
        );
      } else {
        db.prepare('DELETE FROM products WHERE id = ?').run(id);
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/products/round-prices', ownerSession.requireOwner, (req, res, next) => {
    try {
      const rawStep = Number(req.body?.step);
      const step = [50, 100, 500, 1000].includes(rawStep) ? rawStep : 100;
      const categoryId = req.body?.category_id ? Number(req.body.category_id) : null;
      const { isoLocal } = getLocalDateParts();

      const updated = withTransaction(db, () => {
        const rows = toPlainList(
          categoryId
            ? db.prepare('SELECT id, sale_price FROM products WHERE active = 1 AND sale_price > 0 AND category_id = ?').all(categoryId)
            : db.prepare('SELECT id, sale_price FROM products WHERE active = 1 AND sale_price > 0').all()
        );
        const stmt = db.prepare('UPDATE products SET sale_price = ?, updated_at = ? WHERE id = ?');
        let count = 0;
        for (const r of rows) {
          const rounded = Math.round(r.sale_price / step) * step;
          if (rounded !== r.sale_price) {
            stmt.run(rounded, isoLocal, r.id);
            count += 1;
          }
        }
        return count;
      });
      res.json({ ok: true, updated_count: updated, step });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/scan', (req, res, next) => {
    try {
      const rawCode = String(req.query.code || '').trim();
      if (!rawCode) throw new HttpError(400, 'Código vacío');

      const candidates = extractScanCandidates(rawCode);
      const stmt = db.prepare('SELECT id FROM products WHERE barcode = ? AND active = 1 LIMIT 1');

      for (const candidate of candidates) {
        const hit = toPlain(stmt.get(candidate));
        if (hit) {
          return res.json({ matchType: 'product', product: getProductById(db, hit.id) });
        }
      }

      res.json({ matchType: 'not_found', code: normalizeScannedCode(rawCode) });
    } catch (err) {
      next(err);
    }
  });
}
