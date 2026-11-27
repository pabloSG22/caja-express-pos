import { getLocalDateParts, toPlainList } from '../db.mjs';
import { buildCatalogWorkbook, buildReportWorkbook } from '../excelExport.mjs';
import { getDashboardOverview, getReportData } from '../services/reportService.mjs';
import { HttpError } from '../utils/httpError.mjs';

function parseStrictDate(raw, fallback) {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return fallback;
  }
  const str = String(raw).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    throw new HttpError(400, 'Fecha inválida (usa formato YYYY-MM-DD)');
  }
  const [y, m, d] = str.split('-').map(Number);
  const check = new Date(y, m - 1, d);
  if (
    check.getFullYear() !== y ||
    check.getMonth() !== m - 1 ||
    check.getDate() !== d
  ) {
    throw new HttpError(400, 'Fecha inválida (usa formato YYYY-MM-DD)');
  }
  return str;
}

export function registerReportRoutes(app, db, { getSetting, ownerSession }) {
  app.get('/api/dashboard/overview', ownerSession.requireOwner, (_req, res) => {
    const businessName = getSetting('business_name', 'Mi Negocio');
    res.json(getDashboardOverview(db, businessName));
  });

  app.get('/api/reports/summary', ownerSession.requireOwner, (req, res, next) => {
    try {
      const today = getLocalDateParts().dateStr;
      const fromDate = parseStrictDate(req.query.from, today);
      const toDate = parseStrictDate(req.query.to, fromDate);
      const salesPage = req.query.sales_page !== undefined ? Number(req.query.sales_page) : 1;
      const salesLimit = req.query.sales_limit !== undefined ? Number(req.query.sales_limit) : 0;
      res.json(getReportData(db, fromDate, toDate, { salesPage, salesLimit }));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/export/report', ownerSession.requireOwner, async (req, res, next) => {
    try {
      const today = getLocalDateParts().dateStr;
      const fromDate = parseStrictDate(req.query.from, today);
      const toDate = parseStrictDate(req.query.to, fromDate);
      const report = getReportData(db, fromDate, toDate);
      const businessName = getSetting('business_name', 'Mi Negocio');
      const buffer = await buildReportWorkbook(report, businessName);
      const fname =
        fromDate === toDate ? `cierre-ventas-${fromDate}.xlsx` : `cierre-ventas-${fromDate}-a-${toDate}.xlsx`;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
      res.send(Buffer.from(buffer));
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/export/catalog', ownerSession.requireOwner, async (_req, res, next) => {
    try {
      const products = toPlainList(
        db
          .prepare(`
            SELECT p.*, c.name AS category_name
            FROM products p
            JOIN categories c ON c.id = p.category_id
            WHERE p.active = 1
            ORDER BY c.sort_order ASC, p.name ASC
          `)
          .all()
      );
      const businessName = getSetting('business_name', 'Mi Negocio');
      const buffer = await buildCatalogWorkbook(products, businessName);
      const today = getLocalDateParts().dateStr;
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="lista-precios-${today}.xlsx"`);
      res.send(Buffer.from(buffer));
    } catch (err) {
      next(err);
    }
  });
}
