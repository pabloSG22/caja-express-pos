import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from './api';
import { CatalogView } from './components/CatalogView';
import { DashboardView } from './components/DashboardView';
import { OwnerPinModal } from './components/OwnerPinModal';
import { PosView } from './components/PosView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar, type AppTab } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastStack, type ToastItem } from './components/ui/ToastStack';
import type { CartItem, Category, DashboardOverview, Product, PublicSettings, Sale } from './types';
import { getTodayLocalStr } from './utils/format';
import { isSoundMuted, setSoundMuted } from './utils/sound';

type ThemeMode = 'light' | 'dark';
type FontScale = 'normal' | 'large' | 'xlarge';

const THEME_KEY = 'caja_express_theme';
const FONT_KEY = 'caja_express_font_scale';
const CART_KEY = 'caja_express_active_cart';
const LAST_SALE_KEY = 'caja_express_last_sale';

function readInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function readInitialFontScale(): FontScale {
  try {
    const val = localStorage.getItem(FONT_KEY);
    if (val === 'normal' || val === 'large' || val === 'xlarge') return val;
  } catch {
    // ignore
  }
  return 'large';
}

function readSessionJson<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [tab, setTab] = useState<AppTab>('pos');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isOwnerMode, setIsOwnerMode] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'unlock' | 'change' | null>(null);
  const [settings, setSettings] = useState<PublicSettings | null>(null);

  const defaultPinActive = settings?.default_pin_active ?? true;
  const businessName = settings?.business_name || 'Mi Negocio';

  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [fontScale, setFontScale] = useState<FontScale>(readInitialFontScale);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => readSessionJson<CartItem[]>(CART_KEY, []));
  const [lastSale, setLastSale] = useState<Sale | null>(() =>
    readSessionJson<Sale | null>(LAST_SALE_KEY, null)
  );

  const [muted, setMuted] = useState(() => isSoundMuted());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale);
    try {
      localStorage.setItem(FONT_KEY, fontScale);
    } catch {
      // ignore
    }
  }, [fontScale]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      if (lastSale) {
        sessionStorage.setItem(LAST_SALE_KEY, JSON.stringify(lastSale));
      }
    } catch {
      // ignore
    }
  }, [lastSale]);

  const notify = useCallback((type: 'success' | 'error' | 'info', msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, type, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const s = await api.getPublicSettings();
      setSettings(s);
      setLoadError('');
      return s;
    } catch (err) {
      setLoadError((err as Error).message || 'No se pudo conectar con el servidor local');
      return null;
    }
  }, []);

  const refreshData = useCallback(
    async (includeOwnerData = isOwnerMode) => {
      try {
        const [cats, prods, ov] = await Promise.all([
          api.getCategories(),
          api.getProducts(),
          includeOwnerData ? api.getDashboardOverview() : Promise.resolve(null),
        ]);
        setCategories(cats);
        setProducts(prods);
        if (includeOwnerData) {
          setOverview(ov);
        }
        setLoadError('');
      } catch (err) {
        setLoadError((err as Error).message || 'No se pudo conectar con el servidor local');
      } finally {
        setLoading(false);
      }
    },
    [isOwnerMode]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const s = await refreshSettings();
      if (!active) return;
      const ownerActive = Boolean(s?.is_owner);
      if (ownerActive) {
        setIsOwnerMode(true);
      }
      await refreshData(ownerActive);
    })();
    return () => {
      active = false;
    };
  }, [refreshSettings]);

  const navigateTo = useCallback((nextTab: AppTab) => {
    setTab(nextTab);
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pinModalMode) return;
      if (e.key === 'F1') {
        e.preventDefault();
        navigateTo('pos');
      } else if (isOwnerMode && e.key === 'F2') {
        e.preventDefault();
        navigateTo('catalog');
      } else if (isOwnerMode && e.key === 'F4') {
        e.preventDefault();
        navigateTo('reports');
      } else if (isOwnerMode && e.key === 'F5') {
        e.preventDefault();
        navigateTo('settings');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOwnerMode, navigateTo, pinModalMode]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const cycleFontScale = () => {
    setFontScale((prev) =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'normal'
    );
  };

  const exitOwnerMode = async () => {
    await api.logoutOwner().catch(() => {});
    setIsOwnerMode(false);
    setOverview(null);
    setTab('pos');
    setMobileMenuOpen(false);
    notify('info', 'Regresaste al Modo Cobro Rápido.');
  };

  const fontLabel =
    fontScale === 'normal' ? 'Normal' : fontScale === 'large' ? 'Grande' : 'Extra';
  const todayIso = getTodayLocalStr();

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setMobileMenuOpen((v) => !v);
    } else {
      setSidebarOpen((v) => !v);
    }
  };

  const sidebarProps = {
    tab,
    isOwnerMode,
    todayIso,
    onNavigate: navigateTo,
    onOpenUnlockPin: () => {
      setPinModalMode('unlock');
      setMobileMenuOpen(false);
    },
    onExitOwner: exitOwnerMode,
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F5F5F7] text-[#1D1D1F] dark:bg-black dark:text-[#F5F5F7]">
      <TopBar
        businessName={businessName}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={handleToggleSidebar}
        isOwnerMode={isOwnerMode}
        productsCount={products.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        fontLabel={fontLabel}
        onCycleFontScale={cycleFontScale}
        muted={muted}
        onToggleMute={toggleMute}
        onUnlockOwner={() => setPinModalMode('unlock')}
        onExitOwner={exitOwnerMode}
      />

      <div className="flex flex-1 overflow-hidden relative">
        <aside
          className={`hidden lg:block shrink-0 border-r border-black/[0.06] dark:border-white/[0.08] transition-all duration-200 overflow-y-auto ${
            sidebarOpen ? 'w-60' : 'w-16'
          }`}
        >
          <Sidebar collapsed={!sidebarOpen} {...sidebarProps} />
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-50 w-64 max-w-[82vw] h-full shadow-2xl border-r border-black/[0.08] dark:border-white/[0.1]">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-2.5 top-3 z-10 rounded-lg p-1.5 text-[#6E6E73] hover:bg-black/[0.06] dark:text-[#A1A1A6] dark:hover:bg-white/[0.08]"
              >
                <X className="w-4 h-4" />
              </button>
              <Sidebar collapsed={false} {...sidebarProps} />
            </aside>
          </div>
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1480px]">
            {loadError && (
              <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#FF3B30]/30 bg-[#FF3B30]/10 px-4 py-3 text-sm font-medium text-[#D70015] dark:text-[#FF453A]">
                <span>{loadError}</span>
                <button
                  type="button"
                  onClick={() => {
                    refreshSettings();
                    refreshData();
                  }}
                  className="rounded-xl bg-[#FF3B30] px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Reintentar
                </button>
              </div>
            )}

            {loading ? (
              <div className="flex h-96 items-center justify-center text-sm font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Cargando caja y catálogo...
              </div>
            ) : (
              <>
                {isOwnerMode && tab === 'dashboard' && (
                  <DashboardView
                    overview={overview}
                    loading={loading}
                    onNavigate={navigateTo}
                  />
                )}

                {(tab === 'pos' || !isOwnerMode) && (
                  <PosView
                    categories={categories}
                    products={products}
                    cart={cart}
                    setCart={setCart}
                    lastSale={lastSale}
                    setLastSale={setLastSale}
                    isOwnerMode={isOwnerMode}
                    onRefreshData={refreshData}
                    onNotify={notify}
                    scannerActive={!pinModalMode}
                  />
                )}

                {isOwnerMode && tab === 'catalog' && (
                  <CatalogView
                    categories={categories}
                    products={products}
                    onRefreshData={() => refreshData(true)}
                    onNotify={notify}
                  />
                )}

                {isOwnerMode && tab === 'reports' && (
                  <ReportsView onRefreshGlobal={() => refreshData(true)} onNotify={notify} />
                )}

                {isOwnerMode && tab === 'settings' && (
                  <SettingsView
                    settings={settings}
                    onRefreshSettings={refreshSettings}
                    onOpenChangePin={() => setPinModalMode('change')}
                    onNotify={notify}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <OwnerPinModal
        mode={pinModalMode}
        defaultPinActive={defaultPinActive}
        onClose={() => setPinModalMode(null)}
        onUnlocked={() => {
          setIsOwnerMode(true);
          setPinModalMode(null);
          setTab('dashboard');
          refreshData(true);
        }}
        onPinChanged={refreshSettings}
        onNotify={notify}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}

export default App;
