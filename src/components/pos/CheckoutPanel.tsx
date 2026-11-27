import { Banknote, CreditCard } from 'lucide-react';
import { formatCOP, formatThousands } from '../../utils/format';

const PAYMENT_METHODS = [
  { id: 'Efectivo', label: 'Efectivo' },
  { id: 'Nequi', label: 'Nequi' },
  { id: 'Daviplata', label: 'Daviplata' },
  { id: 'Transferencia', label: 'Transferencia' },
  { id: 'Tarjeta', label: 'Tarjeta' },
] as const;

const BILL_STEPS = [2000, 5000, 10000, 20000, 50000, 100000];

interface CheckoutPanelProps {
  rawTotalAmount: number;
  totalAmount: number;
  roundingDiff: number;
  roundingStep: 0 | 50 | 100;
  onChangeRoundingStep: (step: 0 | 50 | 100) => void;
  isOwnerMode: boolean;
  totalProfit: number;
  totalCost: number;
  paymentMethod: string;
  onChangePaymentMethod: (method: string) => void;
  cashPaidStr: string;
  cashPaid: number;
  onChangeCashPaidStr: (val: string) => void;
  changeAmount: number;
  canConfirm: boolean;
  submittingSale: boolean;
  onConfirmSale: () => void;
}

export function CheckoutPanel({
  rawTotalAmount,
  totalAmount,
  roundingDiff,
  roundingStep,
  onChangeRoundingStep,
  isOwnerMode,
  totalProfit,
  totalCost,
  paymentMethod,
  onChangePaymentMethod,
  cashPaidStr,
  cashPaid,
  onChangeCashPaidStr,
  changeAmount,
  canConfirm,
  submittingSale,
  onConfirmSale,
}: CheckoutPanelProps) {
  return (
    <div className="border-t border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] p-4 space-y-4">
      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3.5 space-y-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
              Total a cobrar
            </span>
            {roundingDiff !== 0 && (
              <div className="text-[11px] font-medium text-[#0071E3] dark:text-[#0A84FF] tabular-nums mt-0.5">
                Subtotal: {formatCOP(rawTotalAmount)} (
                {roundingDiff > 0 ? `+${formatCOP(roundingDiff)}` : formatCOP(roundingDiff)})
              </div>
            )}
            {isOwnerMode && (
              <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums mt-0.5">
                Ganancia: <span className="font-medium text-[#248A3D] dark:text-[#30D158]">{formatCOP(totalProfit)}</span> · Costo:{' '}
                <span>{formatCOP(totalCost)}</span>
              </div>
            )}
          </div>
          <div className="text-3xl sm:text-[34px] font-semibold tabular-nums tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            {formatCOP(totalAmount)}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
          <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
            Redondeo de efectivo:
          </span>
          <div className="inline-flex rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] p-0.5">
            {(
              [
                [0, 'Exacto'],
                [50, 'A $50'],
                [100, 'A $100'],
              ] as const
            ).map(([stepVal, label]) => (
              <button
                key={stepVal}
                type="button"
                onClick={() => onChangeRoundingStep(stepVal)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                  roundingStep === stepVal
                    ? 'bg-white dark:bg-[#1C1C1E] text-[#0071E3] dark:text-[#0A84FF] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
          Método de pago
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangePaymentMethod(m.id)}
              className={`flex-1 min-w-[5rem] rounded-full py-2 px-2.5 text-xs font-medium transition ${
                paymentMethod === m.id
                  ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                  : 'border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.03]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {paymentMethod === 'Efectivo' ? (
        <>
          <div className="space-y-2.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
              <Banknote className="w-4 h-4 text-[#248A3D] dark:text-[#30D158]" />
              Efectivo recibido
            </label>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-medium text-[#86868B]">
                $
              </span>
              <input
                data-scanner-safe="true"
                type="text"
                inputMode="numeric"
                value={formatThousands(cashPaidStr)}
                onChange={(e) => onChangeCashPaidStr(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="0"
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#1C1C1E] pl-10 pr-4 py-2.5 text-right text-2xl font-semibold tabular-nums tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#C7C7CC] dark:placeholder:text-[#48484A] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCashPaidStr(totalAmount > 0 ? String(totalAmount) : '')}
                className="rounded-xl bg-[#34C759]/12 py-2 px-2 text-xs font-semibold text-[#248A3D] dark:text-[#30D158] hover:bg-[#34C759]/20 transition"
              >
                Exacto
              </button>
              {BILL_STEPS.map((bill) => (
                <button
                  key={bill}
                  type="button"
                  onClick={() => onChangeCashPaidStr(String(cashPaid + bill))}
                  className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#2C2C2E] py-2 px-1 text-xs font-medium tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#0071E3]/40 transition"
                >
                  +{formatCOP(bill)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChangeCashPaidStr('')}
                className="rounded-xl bg-[#FF3B30]/10 py-2 px-2 text-xs font-medium text-[#D70015] dark:text-[#FF453A] hover:bg-[#FF3B30]/15 transition"
              >
                Borrar
              </button>
            </div>
          </div>

          <div>
            {totalAmount === 0 ? (
              <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] px-4 py-3 text-center text-xs text-[#86868B] dark:text-[#8E8E93]">
                Agrega valores o productos para calcular las vueltas.
              </div>
            ) : changeAmount >= 0 ? (
              <div className="rounded-2xl border border-[#34C759]/30 bg-[#34C759]/12 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#248A3D] dark:text-[#30D158]">
                  Devolver al cliente
                </span>
                <span className="text-3xl font-semibold tabular-nums tracking-[-0.02em] text-[#248A3D] dark:text-[#30D158]">
                  {formatCOP(changeAmount)}
                </span>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#D70015] dark:text-[#FF453A]">
                  Falta por pagar
                </span>
                <span className="text-2xl font-semibold tabular-nums tracking-[-0.02em] text-[#D70015] dark:text-[#FF453A]">
                  {formatCOP(Math.abs(changeAmount))}
                </span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-[#0071E3]/25 bg-[#0071E3]/[0.08] dark:bg-[#0A84FF]/15 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0071E3] dark:text-[#0A84FF]">
            <CreditCard className="w-4 h-4" />
            Pago exacto por {paymentMethod}
          </div>
          <span className="text-sm font-semibold tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
            $0 vueltas
          </span>
        </div>
      )}

      <button
        type="button"
        disabled={!canConfirm}
        onClick={onConfirmSale}
        className="w-full rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-3.5 text-sm font-semibold text-white shadow-[0_2px_6px_rgba(0,113,227,0.25)] transition hover:bg-[#0077ED] dark:hover:bg-[#409CFF] disabled:cursor-not-allowed disabled:bg-black/[0.08] dark:disabled:bg-white/[0.08] disabled:text-[#86868B] disabled:shadow-none"
      >
        {submittingSale ? 'Registrando venta...' : 'Cobrar y Terminar Venta (F9)'}
      </button>
    </div>
  );
}
