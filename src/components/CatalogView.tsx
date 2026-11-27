import { useEffect, useMemo, useState } from 'react';
import {
  Barcode,
  Download,
  Edit3,
  FolderPlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../api';
import type { Category, Product } from '../types';
import { formatCOP, formatThousands, normalizeText, parseIntegerDigits } from '../utils/format';
import { PaginationBar } from './PaginationBar';

interface CatalogViewProps {
  categories: Category[];
  products: Product[];
  onRefreshData: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function CatalogView({ categories, products, onRefreshData, onNotify }: CatalogViewProps) {
  const [selectedCatId, setSelectedCatId] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCatId, setProdCatId] = useState<number>(categories[0]?.id || 1);
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodCostStr, setProdCostStr] = useState('');
  const [prodPriceStr, setProdPriceStr] = useState('');
  const [savingProd, setSavingProd] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const [roundingBusy, setRoundingBusy] = useState(false);

  const filteredProducts = useMemo(() => {
    const tokens = normalizeText(search).split(' ').filter(Boolean);
    return products.filter((p) => {
      if (selectedCatId !== 'all' && p.category_id !== selectedCatId) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeText(`${p.name} ${p.category_name} ${p.barcode || ''}`);
      return tokens.every((t) => hay.includes(t));
    });
  }, [products, selectedCatId, search]);

  useEffect(() => {
    setPage(1);
  }, [selectedCatId, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedProducts = useMemo(
    () => filteredProducts.slice((page - 1) * pageSize, page * pageSize),
    [filteredProducts, page, pageSize]
  );

  const openCreateProduct = () => {
    setEditingProd(null);
    setProdName('');
    setProdCatId(selectedCatId === 'all' ? categories[0]?.id || 1 : selectedCatId);
    setProdBarcode('');
    setProdCostStr('');
    setProdPriceStr('');
    setProdModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProd(p);
    setProdName(p.name);
    setProdCatId(p.category_id);
    setProdBarcode(p.barcode || '');
    setProdCostStr(p.cost_price > 0 ? String(p.cost_price) : '');
    setProdPriceStr(p.sale_price > 0 ? String(p.sale_price) : '');
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const salePrice = parseIntegerDigits(prodPriceStr);
    const costPrice = parseIntegerDigits(prodCostStr);
    if (!prodName.trim()) {
      onNotify('error', 'El nombre del producto es obligatorio.');
      return;
    }
    setSavingProd(true);
    try {
      if (editingProd) {
        await api.updateProduct(editingProd.id, {
          category_id: prodCatId,
          name: prodName.trim(),
          barcode: prodBarcode.trim() || null,
          cost_price: costPrice,
          sale_price: salePrice,
        });
        onNotify('success', 'Producto actualizado.');
      } else {
        await api.createProduct({
          category_id: prodCatId,
          name: prodName.trim(),
          barcode: prodBarcode.trim() || null,
          cost_price: costPrice,
          sale_price: salePrice,
        });
        onNotify('success', 'Producto guardado en el catálogo.');
      }
      setProdModalOpen(false);
      await onRefreshData();
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!window.confirm(`¿Eliminar "${p.name}" del catálogo?`)) return;
    try {
      await api.deleteProduct(p.id);
      onNotify('info', `"${p.name}" eliminado.`);
      await onRefreshData();
    } catch (err) {
      onNotify('error', (err as Error).message);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      onNotify('error', 'Escribe el nombre de la categoría.');
      return;
    }
    setSavingCat(true);
    try {
      if (editingCat) {
        await api.updateCategory(editingCat.id, { name: catName.trim() });
        onNotify('success', 'Categoría renombrada.');
      } else {
        await api.createCategory({ name: catName.trim().toUpperCase() });
        onNotify('success', 'Categoría creada.');
      }
      setCatModalOpen(false);
      await onRefreshData();
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?`)) return;
    try {
      await api.deleteCategory(cat.id);
      if (selectedCatId === cat.id) setSelectedCatId('all');
      onNotify('info', `Categoría "${cat.name}" eliminada.`);
      await onRefreshData();
    } catch (err) {
      onNotify('error', (err as Error).message);
    }
  };

  const handleRoundPrices = async (step: 50 | 100 | 500 | 1000) => {
    const scopeLabel =
      selectedCatId === 'all'
        ? 'todos los productos'
        : `la categoría "${categories.find((c) => c.id === selectedCatId)?.name || ''}"`;
    if (!window.confirm(`¿Redondear precios de venta al múltiplo de $${step} más cercano en ${scopeLabel}?`)) {
      return;
    }
    setRoundingBusy(true);
    try {
      const res = await api.roundPrices({
        category_id: selectedCatId === 'all' ? null : selectedCatId,
        step,
      });
      onNotify(
        'success',
        res.updated_count > 0
          ? `${res.updated_count} precios redondeados a $${step}.`
          : `Los precios ya estaban redondeados a $${step}.`
      );
      await onRefreshData();
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setRoundingBusy(false);
    }
  };

  const liveCost = parseIntegerDigits(prodCostStr);
  const liveSale = parseIntegerDigits(prodPriceStr);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
        <div>
          <h1 className="text-lg font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Catálogo Rápido de Precios
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
            {products.length} productos guardados · Sin control de unidades en inventario
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingCat(null);
              setCatName('');
              setCatModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.03]"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
            Nueva Categoría
          </button>

          <a
            href="/api/export/catalog"
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#2C2C2E] px-3.5 py-2 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.03]"
          >
            <Download className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
            Exportar (.xlsx)
          </a>

          <button
            type="button"
            onClick={openCreateProduct}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0077ED]"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuevo Producto
          </button>
        </div>
      </div>

      {/* Categorías + Herramienta de Redondeo */}
      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCatId('all')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              selectedCatId === 'all'
                ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
            }`}
          >
            Todas ({products.length})
          </button>
          {categories.map((cat) => (
            <div key={cat.id} className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setSelectedCatId(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCatId === cat.id
                    ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                    : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6]'
                }`}
              >
                {cat.name} ({cat.product_count})
              </button>
              {selectedCatId === cat.id && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(cat);
                      setCatName(cat.name);
                      setCatModalOpen(true);
                    }}
                    title="Renombrar categoría"
                    className="rounded-full p-1.5 text-[#86868B] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#0071E3]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {cat.product_count === 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat)}
                      title="Eliminar categoría"
                      className="rounded-full p-1.5 text-[#86868B] hover:bg-[#FF3B30]/10 hover:text-[#FF3B30]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-black/[0.05] dark:border-white/[0.06]">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o código de barras..."
              className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-10 pr-8 py-2 text-xs text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#86868B]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] mr-1">
              <Sparkles className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
              Redondear precios:
            </span>
            {([50, 100, 500, 1000] as const).map((step) => (
              <button
                key={step}
                type="button"
                disabled={roundingBusy}
                onClick={() => handleRoundPrices(step)}
                className="rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2.5 py-1 text-[11px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:border-[#0071E3]/40 disabled:opacity-50 transition tabular-nums"
              >
                A {formatCOP(step)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabla de Productos */}
      <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Código de barras</th>
                <th className="px-4 py-3 text-right">Costo</th>
                <th className="px-4 py-3 text-right">Precio venta</th>
                <th className="px-4 py-3 text-right">Ganancia</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#86868B]">
                    No hay productos guardados que coincidan.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {p.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2.5 py-0.5 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                        {p.category_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {p.barcode ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] px-2 py-0.5">
                          <Barcode className="w-3 h-3 text-[#0071E3] dark:text-[#0A84FF]" />
                          {p.barcode}
                        </span>
                      ) : (
                        <span className="text-[#86868B]">Sin código</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#6E6E73] dark:text-[#A1A1A6]">
                      {formatCOP(p.cost_price)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0071E3] dark:text-[#0A84FF]">
                      {formatCOP(p.sale_price)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#248A3D] dark:text-[#30D158]">
                      {formatCOP(p.profit)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          title="Editar producto"
                          className="rounded-lg p-1.5 text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#0071E3]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          title="Eliminar producto"
                          className="rounded-lg p-1.5 text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-[#FF3B30]/10 hover:text-[#FF3B30]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={page}
          totalPages={totalPages}
          totalItems={filteredProducts.length}
          pageSize={pageSize}
          itemLabel="productos"
          pageSizeOptions={[25, 50, 100]}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setPageSize(sz);
            setPage(1);
          }}
        />
      </div>

      {/* Modal Producto */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-lg rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-4">
              <h3 className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {editingProd ? 'Editar producto' : 'Nuevo producto rápido'}
              </h3>
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="rounded-lg p-1.5 text-[#86868B] hover:bg-black/[0.05]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  Nombre del producto *
                </label>
                <input
                  data-scanner-safe="true"
                  type="text"
                  required
                  autoFocus
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ej. Café Molido 250g"
                  className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    Categoría *
                  </label>
                  <select
                    value={prodCatId}
                    onChange={(e) => setProdCatId(Number(e.target.value))}
                    className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    Código de barras / QR (opcional)
                  </label>
                  <input
                    data-scanner-safe="true"
                    type="text"
                    value={prodBarcode}
                    onChange={(e) => setProdBarcode(e.target.value)}
                    placeholder="Escanea o escribe el código"
                    className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 font-mono text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    Costo base (opcional)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#86868B]">$</span>
                    <input
                      data-scanner-safe="true"
                      type="text"
                      inputMode="numeric"
                      value={formatThousands(prodCostStr)}
                      onChange={(e) => setProdCostStr(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="0"
                      className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-7 pr-3 py-2.5 text-sm font-semibold tabular-nums text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                    Precio de venta *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#86868B]">$</span>
                    <input
                      data-scanner-safe="true"
                      type="text"
                      inputMode="numeric"
                      required
                      value={formatThousands(prodPriceStr)}
                      onChange={(e) => setProdPriceStr(e.target.value.replace(/[^\d]/g, ''))}
                      placeholder="5.000"
                      className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] pl-7 pr-3 py-2.5 text-sm font-semibold tabular-nums text-[#0071E3] dark:text-[#0A84FF] focus:border-[#0071E3] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-[#6E6E73] dark:text-[#A1A1A6]">Ganancia estimada por unidad:</span>
                <span
                  className={`font-semibold tabular-nums ${
                    liveSale - liveCost >= 0 ? 'text-[#248A3D] dark:text-[#30D158]' : 'text-[#FF3B30]'
                  }`}
                >
                  {formatCOP(liveSale - liveCost)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setProdModalOpen(false)}
                className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingProd}
                className="rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-50"
              >
                {savingProd ? 'Guardando...' : editingProd ? 'Guardar Cambios' : 'Crear Producto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Categoría */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
          <form
            onSubmit={handleSaveCategory}
            className="w-full max-w-sm rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-4">
              <h3 className="text-base font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {editingCat ? 'Renombrar categoría' : 'Nueva categoría'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-lg p-1.5 text-[#86868B] hover:bg-black/[0.05]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5">
              <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Nombre de la categoría
              </label>
              <input
                data-scanner-safe="true"
                type="text"
                required
                autoFocus
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ej. BEBIDAS, PANADERÍA..."
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD] dark:bg-[#161617] px-5 py-3.5">
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] px-4 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCat}
                className="rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-50"
              >
                {savingCat ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
