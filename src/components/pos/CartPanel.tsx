import { Barcode, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import type { CartItem } from '../../types';
import { formatCOP } from '../../utils/format';

interface CartPanelProps {
  cart: CartItem[];
  totalUnits: number;
  isOwnerMode: boolean;
  confirmClear: boolean;
  onRequestClear: () => void;
  onCancelClear: () => void;
  onConfirmClear: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  editingPriceKey: string | null;
  editingPriceVal: string;
  onStartEditPrice: (key: string, price: number) => void;
  onChangeEditPrice: (val: string) => void;
  onCommitEditPrice: (key: string) => void;
  onCancelEditPrice: () => void;
}

export function CartPanel({
  cart,
  totalUnits,
  isOwnerMode,
  confirmClear,
  onRequestClear,
  onCancelClear,
  onConfirmClear,
  onUpdateQty,
  onRemoveItem,
  editingPriceKey,
  editingPriceVal,
  onStartEditPrice,
  onChangeEditPrice,
  onCommitEditPrice,
  onCancelEditPrice,
}: CartPanelProps) {
  return (
    <>
      <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Cuenta actual ({totalUnits} {totalUnits === 1 ? 'ítem' : 'ítems'})
          </h2>
        </div>

        {cart.length > 0 &&
          (confirmClear ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onConfirmClear}
                className="rounded-full bg-[#FF3B30] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
              >
                Vaciar cuenta
              </button>
              <button
                type="button"
                onClick={onCancelClear}
                className="rounded-full border border-black/[0.1] dark:border-white/[0.1] px-2.5 py-1 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onRequestClear}
              className="rounded-full border border-black/[0.08] dark:border-white/[0.1] px-3 py-1 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#FF3B30] transition"
            >
              Vaciar
            </button>
          ))}
      </div>

      <div className="max-h-64 overflow-y-auto p-3 space-y-2">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Barcode className="w-8 h-8 mb-2 text-[#86868B]/50" />
            <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              La cuenta está vacía
            </p>
            <p className="mt-0.5 max-w-xs text-xs text-[#86868B] dark:text-[#8E8E93]">
              Agrega un valor rápido o escanea un producto para empezar.
            </p>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl border border-black/[0.05] dark:border-white/[0.07] bg-[#F5F5F7]/70 dark:bg-[#2C2C2E]/60 p-3 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                    {item.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                    {item.category_name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.key)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[#86868B] hover:bg-[#FF3B30]/10 hover:text-[#FF3B30] transition shrink-0"
                  title="Quitar ítem"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
                <div className="inline-flex items-center rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E]">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, -1)}
                    className="flex h-8 w-8 items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] rounded-l-xl"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.key, 1)}
                    className="flex h-8 w-8 items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] rounded-r-xl"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {isOwnerMode && editingPriceKey === item.key ? (
                    <input
                      type="number"
                      min={1}
                      value={editingPriceVal}
                      onChange={(e) => onChangeEditPrice(e.target.value)}
                      onBlur={() => onCommitEditPrice(item.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') onCommitEditPrice(item.key);
                        if (e.key === 'Escape') onCancelEditPrice();
                      }}
                      autoFocus
                      className="w-24 rounded-lg border border-[#0071E3] bg-white dark:bg-[#1C1C1E] px-2 py-1 text-right text-xs font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none"
                    />
                  ) : isOwnerMode ? (
                    <button
                      type="button"
                      onClick={() => onStartEditPrice(item.key, item.unit_price)}
                      title="Clic para ajustar precio (Modo Dueño)"
                      className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] underline decoration-dotted hover:text-[#0071E3] tabular-nums"
                    >
                      c/u {formatCOP(item.unit_price)}
                    </button>
                  ) : (
                    <span className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
                      c/u {formatCOP(item.unit_price)}
                    </span>
                  )}

                  <span className="text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {formatCOP(item.unit_price * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
