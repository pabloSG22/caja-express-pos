import { Barcode, Search, X } from 'lucide-react';
import type { Category, Product } from '../../types';
import { formatCOP } from '../../utils/format';
import { PaginationBar } from '../PaginationBar';

interface ProductGridProps {
  categories: Category[];
  productsCount: number;
  filteredProducts: Product[];
  paginatedProducts: Product[];
  selectedCategoryId: number | 'all';
  onSelectCategory: (id: number | 'all') => void;
  smartInput: string;
  onSmartInputChange: (val: string) => void;
  onClearSmartInput: () => void;
  onSmartKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onSmartSubmit: (e: React.FormEvent) => void;
  onScanCodeClick: () => void;
  onAddProduct: (product: Product) => void;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (next: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function ProductGrid({
  categories,
  productsCount,
  filteredProducts,
  paginatedProducts,
  selectedCategoryId,
  onSelectCategory,
  smartInput,
  onSmartInputChange,
  onClearSmartInput,
  onSmartKeyDown,
  onSmartSubmit,
  onScanCodeClick,
  onAddProduct,
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: ProductGridProps) {
  return (
    <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
      <div className="p-4 space-y-3 border-b border-black/[0.06] dark:border-white/[0.08]">
        <form onSubmit={onSmartSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={smartInput}
              onKeyDown={onSmartKeyDown}
              onChange={(e) => onSmartInputChange(e.target.value)}
              placeholder="Escanea un código o busca un producto guardado..."
              className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-10 pr-9 py-2.5 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:bg-white dark:focus:bg-[#1C1C1E] focus:outline-none transition"
            />
            {smartInput && (
              <button
                type="button"
                onClick={onClearSmartInput}
                title="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#86868B] hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {smartInput.trim() && (
            <button
              type="button"
              onClick={onScanCodeClick}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] shrink-0 transition"
            >
              <Barcode className="w-4 h-4" />
              Buscar código
            </button>
          )}
        </form>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCategoryId === 'all'
                ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Todos ({productsCount})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                selectedCategoryId === cat.id
                  ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                  : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3.5 lg:max-h-[calc(100vh-25rem)] lg:overflow-y-auto">
        {filteredProducts.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#86868B] dark:text-[#8E8E93]">
            {productsCount === 0
              ? 'Usa el cobro rápido arriba para cobrar al instante, o guarda productos frecuentes en Catálogo (Modo Dueño).'
              : `No se encontraron productos para "${smartInput}".`}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onAddProduct(p)}
                className="group flex flex-col justify-between rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#2C2C2E]/70 p-3.5 text-left transition hover:border-[#0071E3]/40 dark:hover:border-[#0A84FF]/50 hover:bg-white dark:hover:bg-[#2C2C2E] hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] active:scale-[0.985]"
              >
                <div>
                  <div className="text-[11px] font-medium text-[#86868B] dark:text-[#8E8E93]">
                    {p.category_name}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#0071E3] dark:group-hover:text-[#0A84FF] leading-snug transition-colors">
                    {p.name}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-black/[0.05] dark:border-white/[0.06] pt-2.5">
                  <span className="text-[11px] text-[#86868B] dark:text-[#8E8E93]">Agregar</span>
                  <span className="text-base font-semibold tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
                    {formatCOP(p.sale_price)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <PaginationBar
        page={page}
        totalPages={totalPages}
        totalItems={filteredProducts.length}
        pageSize={pageSize}
        itemLabel="productos"
        pageSizeOptions={[12, 24, 48]}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </div>
  );
}
