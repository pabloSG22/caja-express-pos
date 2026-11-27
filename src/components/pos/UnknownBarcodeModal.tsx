import { AlertTriangle, Barcode, X } from 'lucide-react';
import type { Category } from '../../types';
import { formatThousands } from '../../utils/format';

interface UnknownBarcodeModalProps {
  unknownCode: string | null;
  isOwnerMode: boolean;
  categories: Category[];
  newProdName: string;
  newProdPriceStr: string;
  newProdCatId: number;
  creatingProd: boolean;
  onChangeName: (val: string) => void;
  onChangePriceStr: (val: string) => void;
  onChangeCategoryId: (id: number) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function UnknownBarcodeModal({
  unknownCode,
  isOwnerMode,
  categories,
  newProdName,
  newProdPriceStr,
  newProdCatId,
  creatingProd,
  onChangeName,
  onChangePriceStr,
  onChangeCategoryId,
  onClose,
  onSubmit,
}: UnknownBarcodeModalProps) {
  if (!unknownCode) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
      {!isOwnerMode ? (
        <div className="w-full max-w-md rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] p-6 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FF9F0A]/15 text-[#FF9F0A]">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Código no guardado aún
          </h3>
          <p className="text-sm text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
            El código <span className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7]">{unknownCode}</span> no está en el
            catálogo todavía. Escribe su valor en{' '}
            <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Cobro rápido</strong> o pide al dueño guardarlo.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-3 text-sm font-semibold text-white hover:bg-[#0077ED] transition"
          >
            Entendido — Volver a Caja
          </button>
        </div>
      ) : (
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-4">
            <div className="flex items-center gap-2">
              <Barcode className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
              <h3 className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Guardar producto escaneado
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#86868B] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-3.5">
            <div className="rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2 text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              Código: <span className="font-mono font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">{unknownCode}</span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Nombre del producto *
              </label>
              <input
                data-scanner-safe="true"
                type="text"
                required
                autoFocus
                value={newProdName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Ej. Coca-Cola 400ml"
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  Precio de venta *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#86868B]">$</span>
                  <input
                    data-scanner-safe="true"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formatThousands(newProdPriceStr)}
                    onChange={(e) => onChangePriceStr(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="3.500"
                    className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-7 pr-3 py-2.5 text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  Categoría
                </label>
                <select
                  value={newProdCatId}
                  onChange={(e) => onChangeCategoryId(Number(e.target.value))}
                  className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={creatingProd}
              className="rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-50"
            >
              {creatingProd ? 'Guardando...' : 'Guardar y Agregar'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
