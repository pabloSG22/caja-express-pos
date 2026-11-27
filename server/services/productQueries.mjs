import { toPlain, toPlainList } from '../db.mjs';
import { HttpError } from '../utils/httpError.mjs';

const BASE_PRODUCT_SELECT = `
  SELECT
    p.*,
    c.name AS category_name,
    c.color AS category_color,
    (p.sale_price - p.cost_price) AS profit
  FROM products p
  JOIN categories c ON c.id = p.category_id
`;

export function getProductById(db, id) {
  return toPlain(db.prepare(`${BASE_PRODUCT_SELECT} WHERE p.id = ?`).get(id));
}

export function listActiveProducts(db) {
  return toPlainList(
    db
      .prepare(`${BASE_PRODUCT_SELECT} WHERE p.active = 1 ORDER BY c.sort_order ASC, p.name ASC`)
      .all()
  );
}

export function assertBarcodeAvailable(db, barcode, excludeId = null) {
  if (!barcode) return;
  const dup = toPlain(
    db
      .prepare(`
        SELECT id, name
        FROM products
        WHERE barcode = ? AND active = 1 AND (? IS NULL OR id <> ?)
        LIMIT 1
      `)
      .get(barcode, excludeId, excludeId)
  );
  if (dup) {
    throw new HttpError(409, `Este código ya pertenece a "${dup.name}"`);
  }
}
