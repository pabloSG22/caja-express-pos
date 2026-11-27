import ExcelJS from 'exceljs';

const COP_FORMAT = '$#,##0';

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) on user-controlled strings.
 */
export function sanitizeExcelText(value) {
  if (value == null) return '';
  const str = String(value);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function styleHeaderRow(row, bgColor = 'FF1D1D1F', textColor = 'FFFFFFFF') {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: textColor }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: bgColor },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FFD1D1D6' } },
    };
  });
}

function autoFitColumns(sheet, minWidth = 12, maxWidth = 48) {
  sheet.columns.forEach((col) => {
    let max = minWidth;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value == null ? '' : String(cell.value);
      const len = val.length + 3;
      if (len > max) max = len;
    });
    col.width = Math.min(max, maxWidth);
  });
}

function applyCurrency(cell) {
  cell.numFmt = COP_FORMAT;
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
}

export async function buildReportWorkbook(report, businessName = 'Mi Negocio') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Caja Express POS';
  wb.created = new Date();

  const { period, kpis, by_product, sales } = report;
  const periodLabel = period.from === period.to ? period.from : `${period.from} a ${period.to}`;
  const safeBiz = sanitizeExcelText(String(businessName || 'Mi Negocio').toUpperCase());

  const wsSummary = wb.addWorksheet('Resumen del Periodo');
  wsSummary.addRow([sanitizeExcelText(`${safeBiz} — CIERRE DE VENTAS (${periodLabel})`)]);
  wsSummary.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FF0071E3' } };
  wsSummary.getRow(1).height = 28;
  wsSummary.addRow([]);

  const kpiHeader = wsSummary.addRow(['INDICADOR', 'VALOR']);
  styleHeaderRow(kpiHeader);

  const kpiRows = [
    ['Ventas Realizadas', kpis.sales_count, false],
    ['Unidades / Ítems Vendidos', kpis.units_sold, false],
    ['Total Cobrado', kpis.total_revenue, true],
    ['Ajuste por Redondeo Neto', kpis.total_rounding || 0, true],
    ['Costo / Valor Base', kpis.total_cost, true],
    ['Ganancias Totales', kpis.total_profit, true],
  ];
  for (const [label, val, isMoney] of kpiRows) {
    const r = wsSummary.addRow([label, val]);
    r.getCell(1).font = { bold: true };
    if (isMoney) applyCurrency(r.getCell(2));
  }

  wsSummary.addRow([]);
  const payTitle = wsSummary.addRow(['VENTAS POR MÉTODO DE PAGO']);
  payTitle.getCell(1).font = { bold: true, size: 12 };
  const payHeader = wsSummary.addRow(['Método de Pago', 'Cantidad Ventas', 'Total Recaudado']);
  styleHeaderRow(payHeader, 'FF2C2C2E', 'FFFFFFFF');
  for (const pm of kpis.by_payment_method || []) {
    const r = wsSummary.addRow([sanitizeExcelText(pm.method), pm.count, pm.total]);
    applyCurrency(r.getCell(3));
  }
  autoFitColumns(wsSummary);

  const wsProd = wb.addWorksheet('Productos Vendidos');
  const prodHeader = wsProd.addRow([
    'Categoría',
    'Producto / Concepto',
    'Unidades Vendidas',
    'Total Vendido',
    'Costo Base',
    'Ganancia',
  ]);
  styleHeaderRow(prodHeader);
  for (const p of by_product) {
    const r = wsProd.addRow([
      sanitizeExcelText(p.category_name || 'Cobro Rápido'),
      sanitizeExcelText(p.product_name),
      p.units_sold,
      p.revenue,
      p.cost_total,
      p.profit,
    ]);
    applyCurrency(r.getCell(4));
    applyCurrency(r.getCell(5));
    applyCurrency(r.getCell(6));
  }
  autoFitColumns(wsProd);

  const wsSales = wb.addWorksheet('Detalle de Ventas');
  const salesHeader = wsSales.addRow([
    'Venta #',
    'Fecha',
    'Hora',
    'Método Pago',
    'Detalle de Productos',
    'Unidades',
    'Subtotal Exacto',
    'Redondeo',
    'Total Cobrado',
    'Recibido',
    'Vueltas',
    'Ganancia',
    'Estado',
  ]);
  styleHeaderRow(salesHeader);
  for (const s of sales) {
    const timeStr = (s.created_at || '').slice(11, 19);
    const itemsSummary = sanitizeExcelText(
      (s.items || [])
        .map((it) => `${it.quantity}x ${sanitizeExcelText(it.product_name)}`)
        .join(' | ')
    );
    const unitsCount = (s.items || []).reduce((acc, it) => acc + it.quantity, 0);
    const r = wsSales.addRow([
      s.id,
      s.sale_date,
      timeStr,
      sanitizeExcelText(s.payment_method),
      itemsSummary,
      unitsCount,
      s.raw_total || s.total_amount,
      s.rounding_adjustment || 0,
      s.total_amount,
      s.amount_paid,
      s.change_given,
      s.total_profit,
      s.voided ? 'ANULADA' : 'ACTIVA',
    ]);
    for (const colIdx of [7, 8, 9, 10, 11, 12]) {
      applyCurrency(r.getCell(colIdx));
    }
  }
  autoFitColumns(wsSales);

  return wb.xlsx.writeBuffer();
}

export async function buildCatalogWorkbook(products, businessName = 'Mi Negocio') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Caja Express POS';
  wb.created = new Date();

  const safeBiz = sanitizeExcelText(String(businessName || 'Mi Negocio').toUpperCase());
  const ws = wb.addWorksheet('Lista de Precios');
  ws.addRow([sanitizeExcelText(`${safeBiz} — LISTA DE PRECIOS`)]);
  ws.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FF0071E3' } };
  ws.addRow([]);

  const header = ws.addRow([
    'Categoría',
    'Producto',
    'Código de Barras',
    'Costo Base',
    'Precio Venta',
    'Ganancia Unidad',
  ]);
  styleHeaderRow(header);

  for (const p of products) {
    const r = ws.addRow([
      sanitizeExcelText(p.category_name),
      sanitizeExcelText(p.name),
      sanitizeExcelText(p.barcode || ''),
      p.cost_price,
      p.sale_price,
      p.sale_price - p.cost_price,
    ]);
    applyCurrency(r.getCell(4));
    applyCurrency(r.getCell(5));
    applyCurrency(r.getCell(6));
  }
  autoFitColumns(ws);

  return wb.xlsx.writeBuffer();
}
