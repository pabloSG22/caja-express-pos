import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { api } from '../api';
import type { CartItem, Category, Product, Sale } from '../types';
import {
  formatCOP,
  looksLikeBarcodeOrQr,
  normalizeText,
  parseIntegerDigits,
} from '../utils/format';
import { playError, playSaleComplete, playScanOk } from '../utils/sound';
import { useBarcodeScanner } from '../utils/useBarcodeScanner';
import { CartPanel } from './pos/CartPanel';
import { CheckoutPanel } from './pos/CheckoutPanel';
import { ProductGrid } from './pos/ProductGrid';
import { QuickChargeBar } from './pos/QuickChargeBar';
import { SaleReceiptModal } from './pos/SaleReceiptModal';
import { UnknownBarcodeModal } from './pos/UnknownBarcodeModal';

interface PosViewProps {
  categories: Category[];
  products: Product[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  lastSale: Sale | null;
  setLastSale: React.Dispatch<React.SetStateAction<Sale | null>>;
  isOwnerMode: boolean;
  onRefreshData: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
  scannerActive: boolean;
}

export function PosView({
  categories,
  products,
  cart,
  setCart,
  lastSale,
  setLastSale,
  isOwnerMode,
  onRefreshData,
  onNotify,
  scannerActive,
}: PosViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [smartInput, setSmartInput] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  const [quickPriceStr, setQuickPriceStr] = useState('');
  const [quickLabel, setQuickLabel] = useState('');
  const quickPriceRef = useRef<HTMLInputElement | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<string>('Efectivo');
  const [roundingStep, setRoundingStep] = useState<0 | 50 | 100>(50);
  const [cashPaidStr, setCashPaidStr] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [submittingSale, setSubmittingSale] = useState(false);

  const [editingPriceKey, setEditingPriceKey] = useState<string | null>(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');

  const [completedSaleModal, setCompletedSaleModal] = useState<Sale | null>(null);
  const [unknownCode, setUnknownCode] = useState<string | null>(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdPriceStr, setNewProdPriceStr] = useState('');
  const [newProdCatId, setNewProdCatId] = useState<number>(1);
  const [creatingProd, setCreatingProd] = useState(false);

  const smartBurstRef = useRef<{ timestamps: number[] }>({ timestamps: [] });
  const modalOpenedAtRef = useRef(0);

  const rawTotalAmount = useMemo(
    () => cart.reduce((acc, item) => acc + item.unit_price * item.quantity, 0),
    [cart]
  );
  const totalUnits = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );
  const totalCost = useMemo(
    () => cart.reduce((acc, item) => acc + item.unit_cost * item.quantity, 0),
    [cart]
  );
  const totalAmount = useMemo(() => {
    if (roundingStep <= 0 || rawTotalAmount <= 0) return rawTotalAmount;
    return Math.max(roundingStep, Math.round(rawTotalAmount / roundingStep) * roundingStep);
  }, [rawTotalAmount, roundingStep]);
  const roundingDiff = totalAmount - rawTotalAmount;
  const totalProfit = totalAmount - totalCost;
  const cashPaid = parseIntegerDigits(cashPaidStr);
  const changeAmount = cashPaid - totalAmount;

  const filteredProducts = useMemo(() => {
    const tokens = normalizeText(smartInput).split(' ').filter(Boolean);
    return products.filter((p) => {
      if (selectedCategoryId !== 'all' && p.category_id !== selectedCategoryId) return false;
      if (tokens.length === 0) return true;
      const hay = normalizeText(`${p.name} ${p.category_name} ${p.barcode || ''}`);
      return tokens.every((tk) => hay.includes(tk));
    });
  }, [products, selectedCategoryId, smartInput]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategoryId, smartInput]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paginatedProducts = useMemo(
    () => filteredProducts.slice((page - 1) * pageSize, page * pageSize),
    [filteredProducts, page, pageSize]
  );

  const addCatalogProduct = useCallback(
    (product: Product) => {
      if (product.sale_price <= 0) {
        playError();
        onNotify('error', `"${product.name}" tiene precio $0. Edita su precio en Catálogo.`);
        return;
      }
      setCart((prev) => {
        const key = `prod-${product.id}`;
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          return next;
        }
        return [
          ...prev,
          {
            key,
            product_id: product.id,
            name: product.name,
            category_name: product.category_name,
            scanned_code: product.barcode,
            quantity: 1,
            unit_cost: product.cost_price,
            unit_price: product.sale_price,
          },
        ];
      });
      playScanOk();
    },
    [onNotify, setCart]
  );

  const handleAddQuickCharge = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseIntegerDigits(quickPriceStr);
    if (val <= 0) {
      playError();
      onNotify('error', 'Escribe un valor mayor a $0 para cobrar.');
      quickPriceRef.current?.focus();
      return;
    }
    const label = quickLabel.trim() || 'Venta rápida';
    setCart((prev) => [
      ...prev,
      {
        key: `quick-${Date.now()}-${Math.random()}`,
        product_id: null,
        name: label,
        category_name: 'COBRO RÁPIDO',
        scanned_code: null,
        quantity: 1,
        unit_cost: 0,
        unit_price: val,
      },
    ]);
    playScanOk();
    setQuickPriceStr('');
    setQuickLabel('');
  };

  const processScannedCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;
      try {
        const res = await api.scanCode(code);
        if (res.matchType === 'product') {
          addCatalogProduct(res.product);
          setSmartInput('');
          return;
        }
        playError();
        setUnknownCode(res.code);
        setNewProdName('');
        setNewProdPriceStr('');
        setNewProdCatId(categories[0]?.id || 1);
        setSmartInput('');
      } catch (err) {
        playError();
        onNotify('error', (err as Error).message);
      }
    },
    [addCatalogProduct, categories, onNotify]
  );

  useBarcodeScanner({
    enabled: scannerActive && !unknownCode && !completedSaleModal,
    onScan: processScannedCode,
  });

  const handleSmartKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const now = Date.now();
    const tsList = smartBurstRef.current.timestamps;
    if (tsList.length > 0 && now - tsList[tsList.length - 1] > 140) {
      smartBurstRef.current.timestamps = [];
    }
    if (e.key.length === 1) {
      smartBurstRef.current.timestamps.push(now);
    }
  };

  const handleSmartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = smartInput.trim();
    const tsList = smartBurstRef.current.timestamps;
    smartBurstRef.current.timestamps = [];
    if (!val) return;

    let isScannerBurst = false;
    if (tsList.length >= 4) {
      const span = tsList[tsList.length - 1] - tsList[0];
      if (span / Math.max(1, tsList.length - 1) < 65) isScannerBurst = true;
    }

    if (isScannerBurst || looksLikeBarcodeOrQr(val)) {
      processScannedCode(val);
    }
  };

  const handleCreateQuickCatalogProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unknownCode) return;
    const price = parseIntegerDigits(newProdPriceStr);
    if (!newProdName.trim() || price <= 0) {
      onNotify('error', 'Escribe nombre y precio mayor a $0.');
      return;
    }
    setCreatingProd(true);
    try {
      const created = await api.createProduct({
        category_id: newProdCatId,
        name: newProdName.trim(),
        barcode: unknownCode,
        sale_price: price,
      });
      addCatalogProduct(created);
      setUnknownCode(null);
      await onRefreshData();
      onNotify('success', `"${created.name}" guardado y agregado a la cuenta.`);
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setCreatingProd(false);
    }
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const commitPriceEdit = (key: string) => {
    const val = Math.max(0, Math.round(Number(editingPriceVal) || 0));
    if (val <= 0) {
      onNotify('error', 'El precio debe ser mayor a $0.');
      setEditingPriceKey(null);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, unit_price: val } : item))
    );
    setEditingPriceKey(null);
  };

  const handleConfirmSale = useCallback(async () => {
    if (cart.length === 0 || submittingSale) return;
    if (paymentMethod === 'Efectivo' && cashPaid < totalAmount) {
      playError();
      onNotify('error', `Faltan ${formatCOP(totalAmount - cashPaid)} para completar el pago.`);
      return;
    }
    setSubmittingSale(true);
    try {
      const sale = await api.createSale({
        items: cart.map((item) => ({
          product_id: item.product_id,
          product_name: item.name,
          scanned_code: item.scanned_code || null,
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          unit_price: item.unit_price,
        })),
        amount_paid: paymentMethod === 'Efectivo' ? cashPaid : totalAmount,
        payment_method: paymentMethod,
        rounding_step: roundingStep,
      });
      playSaleComplete();
      setCart([]);
      setCashPaidStr('');
      setLastSale(sale);
      modalOpenedAtRef.current = Date.now();
      setCompletedSaleModal(sale);
      await onRefreshData();
    } catch (err) {
      playError();
      onNotify('error', (err as Error).message);
    } finally {
      setSubmittingSale(false);
    }
  }, [cart, submittingSale, paymentMethod, cashPaid, totalAmount, roundingStep, onNotify, onRefreshData, setCart, setLastSale]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        if (unknownCode || completedSaleModal) return;
        e.preventDefault();
        handleConfirmSale();
      } else if (e.key === 'Escape') {
        if (unknownCode) {
          e.preventDefault();
          setUnknownCode(null);
        } else if (completedSaleModal && Date.now() - modalOpenedAtRef.current >= 1200) {
          e.preventDefault();
          setCompletedSaleModal(null);
        }
      } else if (e.key === 'Enter' && completedSaleModal) {
        if (Date.now() - modalOpenedAtRef.current < 1200) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        setCompletedSaleModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleConfirmSale, completedSaleModal, unknownCode]);

  const canConfirm =
    cart.length > 0 &&
    !submittingSale &&
    (paymentMethod !== 'Efectivo' || cashPaid >= totalAmount);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      <div className="flex flex-col gap-3 lg:col-span-7">
        <QuickChargeBar
          quickPriceRef={quickPriceRef}
          quickPriceStr={quickPriceStr}
          quickLabel={quickLabel}
          onChangeQuickPriceStr={setQuickPriceStr}
          onChangeQuickLabel={setQuickLabel}
          onSubmit={handleAddQuickCharge}
        />

        <ProductGrid
          categories={categories}
          productsCount={products.length}
          filteredProducts={filteredProducts}
          paginatedProducts={paginatedProducts}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          smartInput={smartInput}
          onSmartInputChange={setSmartInput}
          onClearSmartInput={() => setSmartInput('')}
          onSmartKeyDown={handleSmartKeyDown}
          onSmartSubmit={handleSmartSubmit}
          onScanCodeClick={() => processScannedCode(smartInput)}
          onAddProduct={addCatalogProduct}
          page={page}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(sz) => {
            setPageSize(sz);
            setPage(1);
          }}
        />
      </div>

      <div className="flex flex-col gap-3 lg:col-span-5">
        {lastSale && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#34C759]/25 bg-[#34C759]/[0.08] px-4 py-2.5">
            <div className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
              Última venta #{lastSale.id} · {formatCOP(lastSale.total_amount)} ·{' '}
              <span className="font-semibold text-[#248A3D] dark:text-[#30D158]">
                Vueltas: {formatCOP(lastSale.change_given)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                modalOpenedAtRef.current = Date.now();
                setCompletedSaleModal(lastSale);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-[#2C2C2E] px-3 py-1 text-[11px] font-medium text-[#248A3D] dark:text-[#30D158] border border-[#34C759]/25 hover:bg-white transition"
            >
              <Eye className="w-3.5 h-3.5" />
              Ver detalle
            </button>
          </div>
        )}

        <div className="flex flex-col rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
          <CartPanel
            cart={cart}
            totalUnits={totalUnits}
            isOwnerMode={isOwnerMode}
            confirmClear={confirmClear}
            onRequestClear={() => setConfirmClear(true)}
            onCancelClear={() => setConfirmClear(false)}
            onConfirmClear={() => {
              setCart([]);
              setCashPaidStr('');
              setConfirmClear(false);
            }}
            onUpdateQty={updateCartQty}
            onRemoveItem={removeCartItem}
            editingPriceKey={editingPriceKey}
            editingPriceVal={editingPriceVal}
            onStartEditPrice={(key, price) => {
              setEditingPriceKey(key);
              setEditingPriceVal(String(price));
            }}
            onChangeEditPrice={setEditingPriceVal}
            onCommitEditPrice={commitPriceEdit}
            onCancelEditPrice={() => setEditingPriceKey(null)}
          />

          <CheckoutPanel
            rawTotalAmount={rawTotalAmount}
            totalAmount={totalAmount}
            roundingDiff={roundingDiff}
            roundingStep={roundingStep}
            onChangeRoundingStep={setRoundingStep}
            isOwnerMode={isOwnerMode}
            totalProfit={totalProfit}
            totalCost={totalCost}
            paymentMethod={paymentMethod}
            onChangePaymentMethod={setPaymentMethod}
            cashPaidStr={cashPaidStr}
            cashPaid={cashPaid}
            onChangeCashPaidStr={setCashPaidStr}
            changeAmount={changeAmount}
            canConfirm={canConfirm}
            submittingSale={submittingSale}
            onConfirmSale={handleConfirmSale}
          />
        </div>
      </div>

      <SaleReceiptModal
        sale={completedSaleModal}
        onClose={() => setCompletedSaleModal(null)}
      />

      <UnknownBarcodeModal
        unknownCode={unknownCode}
        isOwnerMode={isOwnerMode}
        categories={categories}
        newProdName={newProdName}
        newProdPriceStr={newProdPriceStr}
        newProdCatId={newProdCatId}
        creatingProd={creatingProd}
        onChangeName={setNewProdName}
        onChangePriceStr={setNewProdPriceStr}
        onChangeCategoryId={setNewProdCatId}
        onClose={() => setUnknownCode(null)}
        onSubmit={handleCreateQuickCatalogProduct}
      />
    </div>
  );
}
