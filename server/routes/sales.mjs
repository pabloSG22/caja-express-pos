import { getLocalDateParts, toPlain, toPlainList, withTransaction } from '../db.mjs';
import { HttpError } from '../utils/httpError.mjs';

export function registerSalesRoutes(app, db, ownerSession) {
  app.post('/api/sales', (req, res, next) => {
    try {
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      if (items.length === 0) throw new HttpError(400, 'La cuenta está vacía');

      const isOwner = ownerSession.isOwnerSession(req);
      const paymentMethod = String(req.body?.payment_method || 'Efectivo').trim() || 'Efectivo';
      const notes = String(req.body?.notes || '').trim();
      const rawPaid = Number(req.body?.amount_paid);
      const rawStep = Number(req.body?.rounding_step || 0);
      const roundingStep = rawStep === 50 || rawStep === 100 ? rawStep : 0;

      const sale = withTransaction(db, () => {
        const { dateStr, isoLocal } = getLocalDateParts();

        const saleInfo = db
          .prepare(`
            INSERT INTO sales (
              sale_date, created_at, total_amount, raw_total, rounding_adjustment,
              total_cost, total_profit, amount_paid, change_given, payment_method, notes, voided
            )
            VALUES (?, ?, 0, 0, 0, 0, 0, 0, 0, ?, ?, 0)
          `)
          .run(dateStr, isoLocal, paymentMethod, notes);
        const saleId = Number(saleInfo.lastInsertRowid);

        const getProdStmt = db.prepare(`
          SELECT p.*, c.name AS category_name
          FROM products p
          JOIN categories c ON c.id = p.category_id
          WHERE p.id = ? AND p.active = 1
        `);
        const insertItemStmt = db.prepare(`
          INSERT INTO sale_items (
            sale_id, product_id, product_name, category_name, scanned_code,
            quantity, unit_cost, unit_price, subtotal, cost_total, profit_total
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        let rawTotal = 0;
        let totalCost = 0;

        for (const item of items) {
          const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
          let productId = null;
          let productName = String(item.product_name || 'Venta rápida').trim() || 'Venta rápida';
          let categoryName = 'Cobro Rápido';
          let unitCost = Math.max(0, Math.round(Number(item.unit_cost) || 0));
          let unitPrice = Math.max(0, Math.round(Number(item.unit_price) || 0));

          if (item.product_id) {
            const prod = toPlain(getProdStmt.get(Number(item.product_id)));
            if (!prod) throw new HttpError(404, `Producto #${item.product_id} no encontrado`);
            productId = prod.id;
            productName = prod.name;
            categoryName = prod.category_name;
            unitCost = prod.cost_price;
            // Enforce authoritative catalog price unless authenticated Owner explicitly overrides
            unitPrice =
              isOwner && item.unit_price !== undefined && item.unit_price !== null
                ? Math.max(0, Math.round(Number(item.unit_price) || 0))
                : prod.sale_price;
          }

          if (unitPrice <= 0) {
            throw new HttpError(
              400,
              `El producto "${productName}" tiene precio $0. Configura un precio mayor a $0.`
            );
          }

          const subtotal = unitPrice * qty;
          const costTotal = unitCost * qty;
          const profitTotal = subtotal - costTotal;

          insertItemStmt.run(
            saleId,
            productId,
            productName,
            categoryName,
            item.scanned_code ? String(item.scanned_code).trim() : null,
            qty,
            unitCost,
            unitPrice,
            subtotal,
            costTotal,
            profitTotal
          );

          rawTotal += subtotal;
          totalCost += costTotal;
        }

        const finalTotal =
          roundingStep > 0 && rawTotal > 0
            ? Math.max(roundingStep, Math.round(rawTotal / roundingStep) * roundingStep)
            : rawTotal;
        const roundingAdjustment = finalTotal - rawTotal;
        const totalProfit = finalTotal - totalCost;

        const amountPaid = Number.isFinite(rawPaid) && rawPaid >= 0 ? Math.round(rawPaid) : finalTotal;
        if (paymentMethod === 'Efectivo' && amountPaid < finalTotal) {
          throw new HttpError(400, 'La plata recibida es menor al total de la venta');
        }
        const changeGiven = Math.max(0, amountPaid - finalTotal);

        db.prepare(`
          UPDATE sales
          SET total_amount = ?, raw_total = ?, rounding_adjustment = ?, total_cost = ?, total_profit = ?,
              amount_paid = ?, change_given = ?
          WHERE id = ?
        `).run(finalTotal, rawTotal, roundingAdjustment, totalCost, totalProfit, amountPaid, changeGiven, saleId);

        const fullSale = toPlain(db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId));
        fullSale.items = toPlainList(db.prepare('SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id ASC').all(saleId));
        return fullSale;
      });

      res.status(201).json(sale);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/sales/:id/void', ownerSession.requireOwner, (req, res, next) => {
    try {
      const saleId = Number(req.params.id);
      const sale = toPlain(db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId));
      if (!sale) throw new HttpError(404, 'Venta no encontrada');
      if (sale.voided === 1) throw new HttpError(409, 'Esta venta ya fue anulada');

      const { isoLocal } = getLocalDateParts();
      db.prepare('UPDATE sales SET voided = 1, voided_at = ? WHERE id = ?').run(isoLocal, saleId);

      const updated = toPlain(db.prepare('SELECT * FROM sales WHERE id = ?').get(saleId));
      updated.items = toPlainList(db.prepare('SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id ASC').all(saleId));
      res.json({ ok: true, sale: updated });
    } catch (err) {
      next(err);
    }
  });
}
