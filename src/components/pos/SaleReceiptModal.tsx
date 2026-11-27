import { CheckCircle2 } from 'lucide-react';
import type { Sale } from '../../types';
import { formatCOP } from '../../utils/format';

interface SaleReceiptModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export function SaleReceiptModal({ sale, onClose }: SaleReceiptModalProps) {
  if (!sale) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
      <div className="w-full max-w-md rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] p-6 text-center shadow-2xl space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Venta #{sale.id} registrada
          </h3>
          <p className="mt-1 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
            Comprobante guardado en el cierre de caja del día.
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#2C2C2E] p-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Total ({sale.payment_method})</span>
            <span className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
              {formatCOP(sale.total_amount)}
            </span>
          </div>
          {Boolean(sale.rounding_adjustment) && (
            <div className="flex justify-between text-xs text-[#86868B] dark:text-[#8E8E93]">
              <span>Redondeo aplicado</span>
              <span className="font-medium tabular-nums">
                {(sale.rounding_adjustment || 0) > 0
                  ? `+${formatCOP(sale.rounding_adjustment)}`
                  : formatCOP(sale.rounding_adjustment)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>Efectivo recibido</span>
            <span className="font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
              {formatCOP(sale.amount_paid)}
            </span>
          </div>
          <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#248A3D] dark:text-[#30D158]">
              Devolver
            </span>
            <span className="text-3xl font-semibold tabular-nums tracking-[-0.02em] text-[#248A3D] dark:text-[#30D158]">
              {formatCOP(sale.change_given)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-3 text-sm font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] transition"
        >
          Listo — Siguiente Cliente
        </button>
      </div>
    </div>
  );
}
