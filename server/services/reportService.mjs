import { getLocalDateParts, toPlain, toPlainList } from '../db.mjs';

export function getReportData(db, rawFromDate, rawToDate, options = {}) {
  let fromDate = String(rawFromDate || '').slice(0, 10);
  let toDate = String(rawToDate || fromDate).slice(0, 10);
  if (fromDate && toDate && fromDate > toDate) {
    [fromDate, toDate] = [toDate, fromDate];
  }

  const totalCountRow = toPlain(
    db.prepare('SELECT COUNT(*) AS cnt FROM sales WHERE sale_date BETWEEN ? AND ?').get(fromDate, toDate)
  );
  const totalSalesRows = totalCountRow?.cnt || 0;

  const rawLimit = Number(options.salesLimit || 0);
  const salesLimit = rawLimit > 0 ? Math.min(200, Math.max(1, Math.floor(rawLimit))) : 0;
  const totalPages = salesLimit > 0 ? Math.max(1, Math.ceil(totalSalesRows / salesLimit)) : 1;
  const page =
    salesLimit > 0 ? Math.min(totalPages, Math.max(1, Math.floor(Number(options.salesPage) || 1))) : 1;

  const salesRows =
    salesLimit > 0
      ? toPlainList(
          db
            .prepare(`
              SELECT *
              FROM sales
              WHERE sale_date BETWEEN ? AND ?
              ORDER BY id DESC
              LIMIT ? OFFSET ?
            `)
            .all(fromDate, toDate, salesLimit, (page - 1) * salesLimit)
        )
      : toPlainList(
          db
            .prepare(`
              SELECT *
              FROM sales
              WHERE sale_date BETWEEN ? AND ?
              ORDER BY id DESC
            `)
            .all(fromDate, toDate)
        );

  const itemsBySale = new Map();
  if (salesRows.length > 0) {
    const itemRows =
      salesLimit > 0
        ? toPlainList(
            db
              .prepare(`
                SELECT si.*
                FROM sale_items si
                WHERE si.sale_id IN (${salesRows.map(() => '?').join(',')})
                ORDER BY si.id ASC
              `)
              .all(...salesRows.map((s) => s.id))
          )
        : toPlainList(
            db
              .prepare(`
                SELECT si.*
                FROM sale_items si
                JOIN sales s ON s.id = si.sale_id
                WHERE s.sale_date BETWEEN ? AND ?
                ORDER BY si.id ASC
              `)
              .all(fromDate, toDate)
          );
    for (const item of itemRows) {
      if (!itemsBySale.has(item.sale_id)) {
        itemsBySale.set(item.sale_id, []);
      }
      itemsBySale.get(item.sale_id).push(item);
    }
  }

  for (const s of salesRows) {
    s.items = itemsBySale.get(s.id) || [];
  }

  const kpiAgg = toPlain(
    db
      .prepare(`
        SELECT
          COUNT(*) AS sales_count,
          COALESCE(SUM(total_amount), 0) AS total_revenue,
          COALESCE(SUM(rounding_adjustment), 0) AS total_rounding,
          COALESCE(SUM(total_cost), 0) AS total_cost,
          COALESCE(SUM(total_profit), 0) AS total_profit
        FROM sales
        WHERE sale_date BETWEEN ? AND ? AND voided = 0
      `)
      .get(fromDate, toDate)
  ) || {};

  const unitsAgg = toPlain(
    db
      .prepare(`
        SELECT COALESCE(SUM(si.quantity), 0) AS units_sold
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id
        WHERE s.sale_date BETWEEN ? AND ? AND s.voided = 0
      `)
      .get(fromDate, toDate)
  ) || {};

  const byPaymentMethod = toPlainList(
    db
      .prepare(`
        SELECT
          payment_method AS method,
          COUNT(*) AS count,
          COALESCE(SUM(total_amount), 0) AS total
        FROM sales
        WHERE sale_date BETWEEN ? AND ? AND voided = 0
        GROUP BY payment_method
        ORDER BY total DESC
      `)
      .all(fromDate, toDate)
  );

  const byProduct = toPlainList(
    db
      .prepare(`
        SELECT
          COALESCE(si.product_id, 0) AS product_id,
          si.product_name,
          COALESCE(NULLIF(TRIM(si.category_name), ''), 'Cobro Rápido') AS category_name,
          COALESCE(SUM(si.quantity), 0) AS units_sold,
          COALESCE(SUM(si.subtotal), 0) AS revenue,
          COALESCE(SUM(si.cost_total), 0) AS cost_total,
          COALESCE(SUM(si.profit_total), 0) AS profit
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id
        WHERE s.sale_date BETWEEN ? AND ? AND s.voided = 0
        GROUP BY COALESCE(si.product_id, 0), si.product_name, COALESCE(NULLIF(TRIM(si.category_name), ''), 'Cobro Rápido')
        ORDER BY units_sold DESC, revenue DESC
      `)
      .all(fromDate, toDate)
  );

  const totalRevenue = kpiAgg.total_revenue || 0;
  const totalProfit = kpiAgg.total_profit || 0;
  const profitMarginPct = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 1000) / 10 : 0;

  return {
    period: { from: fromDate, to: toDate },
    kpis: {
      sales_count: kpiAgg.sales_count || 0,
      units_sold: unitsAgg.units_sold || 0,
      total_revenue: totalRevenue,
      total_rounding: kpiAgg.total_rounding || 0,
      total_cost: kpiAgg.total_cost || 0,
      total_profit: totalProfit,
      profit_margin_pct: profitMarginPct,
      by_payment_method: byPaymentMethod,
    },
    by_product: byProduct,
    sales: salesRows,
    sales_pagination: {
      page,
      limit: salesLimit > 0 ? salesLimit : totalSalesRows,
      total: totalSalesRows,
      total_pages: totalPages,
    },
  };
}

export function getDashboardOverview(db, businessName) {
  const now = new Date();
  const todayStr = getLocalDateParts(now).dateStr;
  const monthStartStr = `${todayStr.slice(0, 8)}01`;
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const date = getLocalDateParts(d).dateStr;
    days.push({
      date,
      label: `${dayNames[d.getDay()]} ${d.getDate()}`,
      revenue: 0,
      cost: 0,
      profit: 0,
      sales_count: 0,
    });
  }
  const sevenDaysAgoStr = days[0].date;

  const todayAgg = toPlain(
    db
      .prepare(`
        SELECT
          COUNT(*) AS sales_count,
          COALESCE(SUM(total_amount), 0) AS total_revenue,
          COALESCE(SUM(CASE WHEN payment_method = 'Efectivo' THEN total_amount ELSE 0 END), 0) AS cash_in_box,
          COALESCE(SUM(total_cost), 0) AS total_cost,
          COALESCE(SUM(total_profit), 0) AS total_profit
        FROM sales
        WHERE sale_date = ? AND voided = 0
      `)
      .get(todayStr)
  ) || {};

  const todayUnitsAgg = toPlain(
    db
      .prepare(`
        SELECT COALESCE(SUM(si.quantity), 0) AS units_sold
        FROM sale_items si
        JOIN sales s ON s.id = si.sale_id
        WHERE s.sale_date = ? AND s.voided = 0
      `)
      .get(todayStr)
  ) || {};

  const monthAgg = toPlain(
    db
      .prepare(`
        SELECT
          COUNT(*) AS sales_count,
          COALESCE(SUM(total_amount), 0) AS total_revenue,
          COALESCE(SUM(total_cost), 0) AS total_cost,
          COALESCE(SUM(total_profit), 0) AS total_profit
        FROM sales
        WHERE sale_date BETWEEN ? AND ? AND voided = 0
      `)
      .get(monthStartStr, todayStr)
  ) || {};

  const catCnt = toPlain(db.prepare('SELECT COUNT(*) AS cnt FROM categories').get());
  const prodAgg = toPlain(
    db
      .prepare(`
        SELECT
          COUNT(*) AS total_products,
          SUM(CASE WHEN sale_price <= 0 THEN 1 ELSE 0 END) AS zero_price_count
        FROM products
        WHERE active = 1
      `)
      .get()
  );

  const dailyRows = toPlainList(
    db
      .prepare(`
        SELECT
          sale_date,
          COUNT(*) AS sales_count,
          COALESCE(SUM(total_amount), 0) AS revenue,
          COALESCE(SUM(total_cost), 0) AS cost,
          COALESCE(SUM(total_profit), 0) AS profit
        FROM sales
        WHERE sale_date BETWEEN ? AND ? AND voided = 0
        GROUP BY sale_date
      `)
      .all(sevenDaysAgoStr, todayStr)
  );

  const byDay = new Map(dailyRows.map((r) => [r.sale_date, r]));
  const dailySeries = days.map((d) => {
    const hit = byDay.get(d.date);
    return hit
      ? {
          ...d,
          revenue: hit.revenue || 0,
          cost: hit.cost || 0,
          profit: hit.profit || 0,
          sales_count: hit.sales_count || 0,
        }
      : d;
  });

  return {
    business_name: businessName,
    today: {
      sales_count: todayAgg.sales_count || 0,
      units_sold: todayUnitsAgg.units_sold || 0,
      total_revenue: todayAgg.total_revenue || 0,
      cash_in_box: todayAgg.cash_in_box || 0,
      total_cost: todayAgg.total_cost || 0,
      total_profit: todayAgg.total_profit || 0,
    },
    month: {
      sales_count: monthAgg.sales_count || 0,
      total_revenue: monthAgg.total_revenue || 0,
      total_cost: monthAgg.total_cost || 0,
      total_profit: monthAgg.total_profit || 0,
    },
    catalog: {
      total_categories: catCnt?.cnt || 0,
      total_products: prodAgg?.total_products || 0,
      zero_price_count: prodAgg?.zero_price_count || 0,
    },
    daily_series: dailySeries,
  };
}
