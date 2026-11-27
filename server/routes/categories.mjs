import { getLocalDateParts, toPlain, toPlainList } from '../db.mjs';
import { HttpError } from '../utils/httpError.mjs';

export function registerCategoryRoutes(app, db, ownerSession) {
  app.get('/api/categories', (_req, res) => {
    const rows = toPlainList(
      db
        .prepare(`
          SELECT
            c.*,
            COUNT(p.id) AS product_count
          FROM categories c
          LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
          GROUP BY c.id
          ORDER BY c.sort_order ASC, c.id ASC
        `)
        .all()
    );
    res.json(rows);
  });

  app.post('/api/categories', ownerSession.requireOwner, (req, res, next) => {
    try {
      const name = String(req.body?.name || '').trim();
      if (!name) throw new HttpError(400, 'El nombre de la categoría es obligatorio');

      const dup = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?)').get(name);
      if (dup) throw new HttpError(409, 'Ya existe una categoría con ese nombre');

      const maxSort = toPlain(db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS max_sort FROM categories').get());
      const { isoLocal } = getLocalDateParts();
      const color = String(req.body?.color || '#0071E3').trim();

      const info = db
        .prepare('INSERT INTO categories (name, color, sort_order, created_at) VALUES (?, ?, ?, ?)')
        .run(name, color, (maxSort?.max_sort || 0) + 1, isoLocal);

      const created = toPlain(db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(info.lastInsertRowid)));
      res.status(201).json({ ...created, product_count: 0 });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/categories/:id', ownerSession.requireOwner, (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const current = toPlain(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
      if (!current) throw new HttpError(404, 'Categoría no encontrada');

      const name = req.body?.name != null ? String(req.body.name).trim() : current.name;
      if (!name) throw new HttpError(400, 'El nombre no puede estar vacío');

      const dup = db.prepare('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id <> ?').get(name, id);
      if (dup) throw new HttpError(409, 'Ya existe otra categoría con ese nombre');

      const color = req.body?.color != null ? String(req.body.color).trim() : current.color;
      db.prepare('UPDATE categories SET name = ?, color = ? WHERE id = ?').run(name, color, id);
      res.json(toPlain(db.prepare('SELECT * FROM categories WHERE id = ?').get(id)));
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/categories/:id', ownerSession.requireOwner, (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const activeCnt = toPlain(
        db.prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ? AND active = 1').get(id)
      );
      if ((activeCnt?.cnt || 0) > 0) {
        throw new HttpError(409, 'No puedes eliminar una categoría que tiene productos activos');
      }
      const anyCnt = toPlain(db.prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?').get(id));
      if ((anyCnt?.cnt || 0) > 0) {
        throw new HttpError(409, 'No se puede eliminar porque conserva historial de ventas');
      }
      db.prepare('DELETE FROM categories WHERE id = ?').run(id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });
}
