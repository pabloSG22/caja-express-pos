import { Calculator, Plus } from 'lucide-react';
import { formatThousands } from '../../utils/format';

interface QuickChargeBarProps {
  quickPriceRef: React.RefObject<HTMLInputElement | null>;
  quickPriceStr: string;
  quickLabel: string;
  onChangeQuickPriceStr: (val: string) => void;
  onChangeQuickLabel: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function QuickChargeBar({
  quickPriceRef,
  quickPriceStr,
  quickLabel,
  onChangeQuickPriceStr,
  onChangeQuickLabel,
  onSubmit,
}: QuickChargeBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
          <Calculator className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
          Cobro rápido directo
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#34C759]/12 px-2.5 py-1 text-[11px] font-medium text-[#248A3D] dark:text-[#30D158]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34C759] animate-pulse" />
          Lectora lista
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-medium text-[#86868B]">
            $
          </span>
          <input
            ref={quickPriceRef}
            data-scanner-safe="true"
            type="text"
            inputMode="numeric"
            value={formatThousands(quickPriceStr)}
            onChange={(e) => onChangeQuickPriceStr(e.target.value.replace(/[^\d]/g, ''))}
            placeholder="Valor (ej. 8.930)"
            className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-8 pr-3 py-2.5 text-lg font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] placeholder:text-sm placeholder:font-normal focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:bg-white dark:focus:bg-[#1C1C1E] focus:outline-none transition"
          />
        </div>

        <input
          data-scanner-safe="true"
          type="text"
          value={quickLabel}
          onChange={(e) => onChangeQuickLabel(e.target.value)}
          placeholder="Concepto opcional (Pan, Café...)"
          className="sm:col-span-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:bg-white dark:focus:bg-[#1C1C1E] focus:outline-none transition"
        />

        <button
          type="submit"
          className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] transition shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
        >
          <Plus className="w-4 h-4" />
          Agregar
        </button>
      </div>
    </form>
  );
}
