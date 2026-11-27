import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Database,
  DollarSign,
  Download,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { api } from '../api';
import type { ReportData, Sale } from '../types';
import {
  formatCOP,
  formatTimeShort,
  getMonthStartLocalStr,
  getOffsetLocalStr,
  getTodayLocalStr,
} from '../utils/format';
import { PaginationBar } from './PaginationBar';

interface ReportsViewProps {
  onRefreshGlobal: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const PROD_PAGE_SIZE = 20;

export function ReportsView({ onRefreshGlobal, onNotify }: ReportsViewProps) {
  const [fromDate, setFromDate] = useState(getTodayLocalStr);
  const [toDate, setToDate] = useState(getTodayLocalStr);
  const [salesPage, setSalesPage] = useState(1);
  const [salesPageSize, setSalesPageSize] = useState(20);
  const [prodPage, setProdPage] = useState(1);
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedSaleId, setExpandedSaleId] = useState<number | null>(null);
  const [voidTarget, setVoidTarget] = useState<Sale | null>(null);
  const [voiding, setVoiding] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReport(fromDate, toDate, salesPage, salesPageSize);
      setReport(data);
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, salesPage, salesPageSize, onNotify]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const applyPreset = (from: string, to: string) => {
    setFromDate(from);
    setToDate(to);
    setSalesPage(1);
    setProdPage(1);
  };

  const handleFromDateChange = (nextFrom: string) => {
    setFromDate(nextFrom);
    if (nextFrom && toDate && nextFrom > toDate) setToDate(nextFrom);
    setSalesPage(1);
    setProdPage(1);
  };

  const handleToDateChange = (nextTo: string) => {
    setToDate(nextTo);
    if (nextTo && fromDate && nextTo < fromDate) setFromDate(nextTo);
    setSalesPage(1);
    setProdPage(1);
  };

  const productRows = report?.by_product || [];
  const prodTotalPages = Math.max(1, Math.ceil(productRows.length / PROD_PAGE_SIZE));
  useEffect(() => {
    if (prodPage > prodTotalPages) setProdPage(prodTotalPages);
  }, [prodPage, prodTotalPages]);

  const paginatedProductRows = useMemo(
    () => productRows.slice((prodPage - 1) * PROD_PAGE_SIZE, prodPage * PROD_PAGE_SIZE),
    [productRows, prodPage]
  );

  const handleConfirmVoid = async () => {
    if (!voidTarget) return;
    setVoiding(true);
    try {
      await api.voidSale(voidTarget.id);
      onNotify('info', `Venta #${voidTarget.id} anulada.`);
      setVoidTarget(null);
      await Promise.all([loadReport(), onRefreshGlobal()]);
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setVoiding(false);
    }
  };

  const today = getTodayLocalStr();
  const yesterday = getOffsetLocalStr(-1);
  const last7 = getOffsetLocalStr(-6);
  const monthStart = getMonthStartLocalStr();

  const maxPayTotal = Math.max(
    1,
    ...(report?.kpis.by_payment_method || []).map((pm) => pm.total)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] mr-1">
            <Calendar className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
            Período:
          </div>
          <div className="inline-flex flex-wrap rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] p-0.5">
            {[
              ['Hoy', today, today],
              ['Ayer', yesterday, yesterday],
              ['Últimos 7 días', last7, today],
              ['Este mes', monthStart, today],
            ].map(([label, f, t]) => {
              const active = fromDate === f && toDate === t;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => applyPreset(f, t)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-white dark:bg-[#1C1C1E] text-[#0071E3] dark:text-[#0A84FF] shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 ml-1">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => handleFromDateChange(e.target.value)}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2.5 py-1.5 text-xs text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
            />
            <span className="text-xs text-[#86868B]">a</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => handleToDateChange(e.target.value)}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2.5 py-1.5 text-xs text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
            />
            <button
              type="button"
              onClick={loadReport}
              title="Actualizar"
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] p-1.5 text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#0071E3]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/export/report?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0077ED]"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Cierre (.xlsx)
          </a>
          <a
            href="/api/backup/db"
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            <Database className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
            Respaldo (.db)
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Número de ventas</span>
            <ShoppingBag className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
            {report?.kpis.sales_count ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-[#86868B] tabular-nums">
            {report?.kpis.units_sold ?? 0} ítems vendidos
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Total cobrado</span>
            <DollarSign className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
            {formatCOP(report?.kpis.total_revenue ?? 0)}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(report?.kpis.by_payment_method || []).map((pm) => (
              <span
                key={pm.method}
                className="rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2 py-0.5 text-[10px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums"
              >
                {pm.method}: {formatCOP(pm.total)}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Ganancias</span>
            <TrendingUp className="w-4 h-4 text-[#34C759]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#248A3D] dark:text-[#30D158]">
            {formatCOP(report?.kpis.total_profit ?? 0)}
          </div>
          <div className="mt-1 text-[11px] text-[#86868B] tabular-nums">
            Margen promedio: {report?.kpis.profit_margin_pct ?? 0}%
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Costo base</span>
            <RotateCcw className="w-4 h-4 text-[#6E6E73] dark:text-[#A1A1A6]" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-[-0.02em] tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
            {formatCOP(report?.kpis.total_cost ?? 0)}
          </div>
          <div className="mt-1 text-[11px] text-[#86868B] tabular-nums">
            Redondeo neto:{' '}
            {(report?.kpis.total_rounding || 0) > 0
              ? `+${formatCOP(report?.kpis.total_rounding)}`
              : formatCOP(report?.kpis.total_rounding ?? 0)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] overflow-hidden lg:col-span-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-4 py-3.5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Recaudo por método de pago
            </h3>
            <p className="text-[11px] text-[#86868B]">
              Distribución del dinero recibido en el período
            </p>
          </div>
          <div className="p-4 space-y-3">
            {!report || report.kpis.by_payment_method.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#86868B]">
                No hay ventas registradas en este rango de fechas.
              </p>
            ) : (
              report.kpis.by_payment_method.map((pm) => {
                const pct = Math.max(4, Math.round((pm.total / maxPayTotal) * 100));
                return (
                  <div key={pm.method} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{pm.method}</span>
                        <span className="ml-2 text-[11px] text-[#86868B]">({pm.count} tickets)</span>
                      </div>
                      <span className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {formatCOP(pm.total)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E]">
                      <div
                        className="h-full rounded-full bg-[#0071E3] dark:bg-[#0A84FF]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] overflow-hidden lg:col-span-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
          <div className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-4 py-3.5">
            <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Productos y conceptos vendidos ({productRows.length})
            </h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                <tr>
                  <th className="px-4 py-2.5">Concepto</th>
                  <th className="px-4 py-2.5">Categoría</th>
                  <th className="px-4 py-2.5 text-center">Cant.</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">Ganancia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {!report || productRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#86868B]">
                      Sin ventas en este período.
                    </td>
                  </tr>
                ) : (
                  paginatedProductRows.map((p) => (
                    <tr
                      key={`${p.product_id}-${p.product_name}-${p.category_name}`}
                      className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3 font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {p.product_name}
                      </td>
                      <td className="px-4 py-3 text-[#6E6E73] dark:text-[#A1A1A6]">{p.category_name}</td>
                      <td className="px-4 py-3 text-center font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {p.units_sold}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
                        {formatCOP(p.revenue)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#248A3D] dark:text-[#30D158]">
                        {formatCOP(p.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={prodPage}
            totalPages={prodTotalPages}
            totalItems={productRows.length}
            pageSize={PROD_PAGE_SIZE}
            itemLabel="productos"
            onPageChange={setProdPage}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Historial de ventas ({report?.sales_pagination?.total ?? report?.sales.length ?? 0})
          </h3>
          <span className="text-xs text-[#86868B]">
            Haz clic en una venta para ver su detalle o anular
          </span>
        </div>

        <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
          {!report || report.sales.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#86868B]">
              No hay tickets registrados en este rango.
            </p>
          ) : (
            report.sales.map((sale) => {
              const expanded = expandedSaleId === sale.id;
              const unitsInSale = (sale.items || []).reduce((acc, it) => acc + it.quantity, 0);
              return (
                <div key={sale.id} className={sale.voided ? 'bg-[#FF3B30]/[0.04] opacity-65' : ''}>
                  <div
                    onClick={() => setExpandedSaleId(expanded ? null : sale.id)}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                        #{sale.id}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          <span>{sale.sale_date} · {formatTimeShort(sale.created_at)}</span>
                          <span className="rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2 py-0.5 text-[10px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                            {sale.payment_method}
                          </span>
                          {sale.voided === 1 && (
                            <span className="rounded-full bg-[#FF3B30]/12 px-2 py-0.5 text-[10px] font-semibold text-[#D70015] dark:text-[#FF453A]">
                              Anulada
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#86868B]">
                          {unitsInSale} {unitsInSale === 1 ? 'ítem' : 'ítems'} · Recibido:{' '}
                          {formatCOP(sale.amount_paid)} · Vueltas: {formatCOP(sale.change_given)}
                          {Boolean(sale.rounding_adjustment) &&
                            ` · Redondeo: ${
                              (sale.rounding_adjustment || 0) > 0
                                ? `+${formatCOP(sale.rounding_adjustment)}`
                                : formatCOP(sale.rounding_adjustment)
                            }`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right tabular-nums">
                        <div className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                          {formatCOP(sale.total_amount)}
                        </div>
                        <div className="text-[11px] font-medium text-[#248A3D] dark:text-[#30D158]">
                          +{formatCOP(sale.total_profit)} ganancia
                        </div>
                      </div>
                      {expanded ? (
                        <ChevronUp className="w-4 h-4 text-[#86868B]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#86868B]" />
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-black/[0.05] dark:border-white/[0.06] bg-[#FBFBFD] dark:bg-[#161617] px-4 py-3 space-y-2.5">
                      <div className="space-y-1.5">
                        {sale.items.map((it) => (
                          <div
                            key={it.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                                {it.quantity}x {it.product_name}
                              </span>
                              <span className="ml-2 text-[#86868B]">{it.category_name}</span>
                            </div>
                            <span className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                              {formatCOP(it.subtotal)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {sale.voided === 0 && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => setVoidTarget(sale)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF3B30]/10 px-3 py-1.5 text-xs font-semibold text-[#D70015] dark:text-[#FF453A] hover:bg-[#FF3B30]/15"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Anular venta
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
        <PaginationBar
          page={report?.sales_pagination?.page ?? salesPage}
          totalPages={report?.sales_pagination?.total_pages ?? 1}
          totalItems={report?.sales_pagination?.total ?? report?.sales.length ?? 0}
          pageSize={salesPageSize}
          itemLabel="ventas"
          pageSizeOptions={[20, 50, 100]}
          onPageChange={(next) => {
            setExpandedSaleId(null);
            setSalesPage(next);
          }}
          onPageSizeChange={(sz) => {
            setExpandedSaleId(null);
            setSalesPageSize(sz);
            setSalesPage(1);
          }}
        />
      </div>

      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-semibold text-[#D70015] dark:text-[#FF453A]">
              ¿Anular la venta #{voidTarget.id}?
            </h3>
            <p className="text-sm text-[#6E6E73] dark:text-[#A1A1A6]">
              El monto ({formatCOP(voidTarget.total_amount)}) se descontará del cierre y la venta
              quedará marcada como anulada.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={voiding}
                onClick={handleConfirmVoid}
                className="rounded-xl bg-[#FF3B30] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                {voiding ? 'Anulando...' : 'Sí, anular venta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
