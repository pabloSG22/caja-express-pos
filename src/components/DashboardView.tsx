import { useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  BookOpen,
  DollarSign,
  Download,
  Package,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import type { DashboardDailyPoint, DashboardOverview } from '../types';
import { formatCOP, getTodayLocalStr } from '../utils/format';

interface DashboardViewProps {
  overview: DashboardOverview | null;
  loading: boolean;
  onNavigate: (tab: 'dashboard' | 'pos' | 'catalog' | 'reports' | 'settings') => void;
}

function formatCompactCOP(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${Math.round(val / 1_000)}k`;
  return `$${val}`;
}

export function DashboardView({ overview, loading, onNavigate }: DashboardViewProps) {
  const [hoveredDay, setHoveredDay] = useState<DashboardDailyPoint | null>(null);

  const today = overview?.today || {
    sales_count: 0,
    units_sold: 0,
    total_revenue: 0,
    cash_in_box: 0,
    total_cost: 0,
    total_profit: 0,
  };
  const month = overview?.month || {
    sales_count: 0,
    total_revenue: 0,
    total_cost: 0,
    total_profit: 0,
  };
  const catalog = overview?.catalog || {
    total_categories: 0,
    total_products: 0,
    zero_price_count: 0,
  };
  const series = overview?.daily_series || [];

  const primaryCards = [
    {
      label: 'Efectivo en caja hoy',
      value: formatCOP(today.cash_in_box),
      sub: `${today.sales_count} ventas realizadas hoy`,
      icon: Banknote,
      accent: 'text-[#0071E3] dark:text-[#0A84FF]',
      bgIcon: 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/15',
      valueColor: 'text-[#1D1D1F] dark:text-[#F5F5F7]',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Ventas del día',
      value: formatCOP(today.total_revenue),
      sub: `${today.units_sold} ítems vendidos`,
      icon: DollarSign,
      accent: 'text-[#0071E3] dark:text-[#0A84FF]',
      bgIcon: 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/15',
      valueColor: 'text-[#1D1D1F] dark:text-[#F5F5F7]',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Ganancia hoy',
      value: formatCOP(today.total_profit),
      sub: 'Margen neto del día',
      icon: TrendingUp,
      accent: 'text-[#248A3D] dark:text-[#30D158]',
      bgIcon: 'bg-[#34C759]/12',
      valueColor: 'text-[#248A3D] dark:text-[#30D158]',
      onClick: () => onNavigate('reports'),
    },
    {
      label: 'Costo base hoy',
      value: formatCOP(today.total_cost),
      sub: 'Valor de reposición estimado',
      icon: Package,
      accent: 'text-[#6E6E73] dark:text-[#A1A1A6]',
      bgIcon: 'bg-black/[0.05] dark:bg-white/[0.08]',
      valueColor: 'text-[#1D1D1F] dark:text-[#F5F5F7]',
      onClick: () => onNavigate('reports'),
    },
  ];

  const chartW = 860;
  const chartH = 250;
  const padL = 58;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const rawMax = Math.max(
    10000,
    ...series.flatMap((d) => [d.revenue, d.cost, d.profit])
  );
  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const todayIso = getTodayLocalStr();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Resumen de {overview?.business_name || 'Caja Express'}
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5">
            Ventas rápidas, cobros y cierre diario sin complicaciones de inventario.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] transition shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Ir a Caja
          </button>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.02] dark:hover:bg-[#2C2C2E] transition"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
            Catálogo Rápido
          </button>
          <a
            href={`/api/export/report?from=${encodeURIComponent(todayIso)}&to=${encodeURIComponent(todayIso)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] px-3.5 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Cierre Hoy
          </a>
        </div>
      </div>

      {/* 4 Tarjetas KPI Principales limpias */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {primaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group flex flex-col justify-between rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:border-black/[0.14] dark:hover:border-white/[0.16] hover:shadow-[0_4px_14px_rgba(0,0,0,0.06)]"
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  {card.label}
                </span>
                <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${card.bgIcon}`}>
                  <Icon className={`w-4 h-4 ${card.accent}`} />
                </span>
              </div>
              <div className={`mt-3 text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] tabular-nums ${card.valueColor}`}>
                {loading && !overview ? '...' : card.value}
              </div>
              <div className="mt-1.5 text-[11px] font-normal text-[#86868B] dark:text-[#8E8E93] tabular-nums">
                {card.sub}
              </div>
            </button>
          );
        })}
      </div>

      {/* Fila secundaria compacta */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-black/[0.14] dark:hover:border-white/[0.16] transition"
        >
          <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">Categorías / Productos</div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
            {catalog.total_categories} · {catalog.total_products} refs
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-black/[0.14] dark:hover:border-white/[0.16] transition"
        >
          <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">Ventas del mes</div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
            {formatCOP(month.total_revenue)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-black/[0.14] dark:hover:border-white/[0.16] transition"
        >
          <div className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">Ganancia del mes</div>
          <div className="mt-1 text-sm font-semibold tabular-nums text-[#248A3D] dark:text-[#30D158]">
            {formatCOP(month.total_profit)}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#FF3B30]/40 transition"
        >
          <div className="flex items-center gap-1 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            {catalog.zero_price_count > 0 && <AlertTriangle className="w-3 h-3 text-[#FF3B30]" />}
            Sin precio ($0)
          </div>
          <div
            className={`mt-1 text-sm font-semibold tabular-nums ${
              catalog.zero_price_count > 0
                ? 'text-[#D70015] dark:text-[#FF453A]'
                : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            {catalog.zero_price_count} refs
          </div>
        </button>
      </div>

      {/* Gráfica SVG Minimalista */}
      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              Rendimiento de los últimos 7 días
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5">
              Pasa el cursor sobre un día para ver el detalle exacto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0071E3] dark:bg-[#0A84FF]" /> Ventas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#34C759]" /> Ganancia
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D1D1D6] dark:bg-[#48484A]" /> Costo base
            </span>
          </div>
        </div>

        <div className="min-h-[2.25rem]">
          {hoveredDay ? (
            <div className="inline-flex flex-wrap items-center gap-3 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-4 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums shadow-xs">
              <span className="font-semibold">
                {hoveredDay.label} ({hoveredDay.sales_count} ventas)
              </span>
              <span className="text-[#0071E3] dark:text-[#0A84FF]">
                Vendido: {formatCOP(hoveredDay.revenue)}
              </span>
              <span className="text-[#248A3D] dark:text-[#30D158]">
                Ganancia: {formatCOP(hoveredDay.profit)}
              </span>
              <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                Costo: {formatCOP(hoveredDay.cost)}
              </span>
            </div>
          ) : (
            <div className="text-xs text-[#86868B] dark:text-[#8E8E93] py-1.5">
              Resumen diario de ventas, ganancia neta y costo base.
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[540px] h-64 select-none"
          >
            {yTicks.map((ratio) => {
              const y = padT + plotH - ratio * plotH;
              const val = Math.round(rawMax * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    className="stroke-black/[0.06] dark:stroke-white/[0.08]"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#86868B] dark:fill-[#8E8E93] text-[11px] font-medium tabular-nums"
                  >
                    {formatCompactCOP(val)}
                  </text>
                </g>
              );
            })}

            {series.map((d, idx) => {
              const groupW = plotW / Math.max(1, series.length);
              const cx = padL + idx * groupW + groupW / 2;
              const barW = Math.min(20, groupW * 0.22);
              const gap = 5;
              const isHovered = hoveredDay?.date === d.date;

              const bars = [
                { val: d.revenue, cls: 'fill-[#0071E3] dark:fill-[#0A84FF]', name: 'Ventas' },
                { val: d.profit, cls: 'fill-[#34C759]', name: 'Ganancia' },
                { val: d.cost, cls: 'fill-[#D1D1D6] dark:fill-[#48484A]', name: 'Costo' },
              ];

              const startX = cx - (bars.length * barW + (bars.length - 1) * gap) / 2;

              return (
                <g
                  key={d.date}
                  onMouseEnter={() => setHoveredDay(d)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={padL + idx * groupW}
                    y={padT}
                    width={groupW}
                    height={plotH}
                    rx={12}
                    className={isHovered ? 'fill-black/[0.03] dark:fill-white/[0.04]' : 'fill-transparent'}
                  />
                  {bars.map((b, bIdx) => {
                    const h = Math.max(b.val > 0 ? 6 : 3, (b.val / rawMax) * plotH);
                    const x = startX + bIdx * (barW + gap);
                    const y = padT + plotH - h;
                    return (
                      <rect
                        key={b.name}
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx={6}
                        className={b.cls}
                        opacity={b.val === 0 ? 0.3 : isHovered ? 1 : 0.9}
                      >
                        <title>{`${d.label}: ${b.name} ${formatCOP(b.val)}`}</title>
                      </rect>
                    );
                  })}
                  <text
                    x={cx}
                    y={padT + plotH + 22}
                    textAnchor="middle"
                    className={`text-[11px] font-medium ${
                      isHovered
                        ? 'fill-[#1D1D1F] dark:fill-[#F5F5F7]'
                        : 'fill-[#6E6E73] dark:fill-[#A1A1A6]'
                    }`}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
