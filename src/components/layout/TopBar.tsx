import { Calculator, Lock, Menu, Moon, Sun, Type, Unlock, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  businessName: string;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  isOwnerMode: boolean;
  productsCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  fontLabel: string;
  onCycleFontScale: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onUnlockOwner: () => void;
  onExitOwner: () => void;
}

export function TopBar({
  businessName,
  sidebarOpen,
  onToggleSidebar,
  isOwnerMode,
  productsCount,
  theme,
  onToggleTheme,
  fontLabel,
  onCycleFontScale,
  muted,
  onToggleMute,
  onUnlockOwner,
  onExitOwner,
}: TopBarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] bg-[#FBFBFD]/85 dark:bg-[#161617]/85 backdrop-blur-xl z-30">
      <div className="flex items-center h-full min-w-0">
        <div
          className={`flex h-full items-center gap-2.5 border-r border-black/[0.06] dark:border-white/[0.08] px-4 transition-all ${
            sidebarOpen ? 'lg:w-60' : 'lg:w-16 lg:justify-center lg:px-2'
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]">
            <Calculator className="w-4 h-4" />
          </div>
          <div className={`min-w-0 ${sidebarOpen ? 'block' : 'lg:hidden'}`}>
            <div className="truncate text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              {businessName || 'Caja Express'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleSidebar}
          title="Mostrar u ocultar barra lateral"
          className="ml-2 flex h-9 w-9 items-center justify-center rounded-xl text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition"
        >
          <Menu className="w-4 h-4" />
        </button>

        {isOwnerMode && (
          <span className="hidden md:inline-block ml-3 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
            {productsCount} productos rápidos configurados · Sin control de stock
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 px-3 sm:px-5">
        <button
          type="button"
          onClick={onToggleTheme}
          title="Cambiar entre apariencia clara y oscura"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-[#2C2C2E] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#3A3A3C] transition"
        >
          {theme === 'light' ? (
            <>
              <Moon className="w-3.5 h-3.5 text-[#6E6E73]" />
              <span className="hidden sm:inline">Oscuro</span>
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5 text-[#FF9F0A]" />
              <span className="hidden sm:inline">Claro</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onCycleFontScale}
          title="Cambiar tamaño de texto"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-[#2C2C2E] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#3A3A3C] transition"
        >
          <Type className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
          <span className="hidden sm:inline">{fontLabel}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Activar sonidos' : 'Silenciar sonidos'}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/80 dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-white dark:hover:bg-[#3A3A3C] transition"
        >
          {muted ? (
            <VolumeX className="w-3.5 h-3.5 text-[#FF3B30]" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-[#34C759]" />
          )}
        </button>

        {isOwnerMode ? (
          <button
            type="button"
            onClick={onExitOwner}
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0071E3] dark:bg-[#0A84FF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] transition shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
          >
            <Unlock className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Modo Caja</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onUnlockOwner}
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white/90 dark:bg-[#2C2C2E] px-3.5 py-1.5 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-white dark:hover:bg-[#3A3A3C] transition"
          >
            <Lock className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF] shrink-0" />
            <span>Dueño</span>
          </button>
        )}
      </div>
    </header>
  );
}
