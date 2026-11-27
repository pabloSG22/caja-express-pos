import {
  BarChart3,
  BookOpen,
  Download,
  FileSpreadsheet,
  Home,
  Lock,
  Settings,
  ShoppingCart,
  Unlock,
  UserCircle2,
} from 'lucide-react';

export type AppTab = 'dashboard' | 'pos' | 'catalog' | 'reports' | 'settings';

interface SidebarProps {
  collapsed: boolean;
  tab: AppTab;
  isOwnerMode: boolean;
  todayIso: string;
  onNavigate: (nextTab: AppTab) => void;
  onOpenUnlockPin: () => void;
  onExitOwner: () => void;
}

export function Sidebar({
  collapsed,
  tab,
  isOwnerMode,
  todayIso,
  onNavigate,
  onOpenUnlockPin,
  onExitOwner,
}: SidebarProps) {
  const navBtnClass = (active: boolean) =>
    `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${
      collapsed ? 'justify-center px-2' : ''
    } ${
      active
        ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
        : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:bg-black/[0.04] dark:hover:bg-white/[0.07]'
    }`;

  const toolLinkClass = `w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.07] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition ${
    collapsed ? 'justify-center px-2' : ''
  }`;

  return (
    <div className="flex h-full flex-col justify-between bg-[#FBFBFD]/85 dark:bg-[#161617]/85 backdrop-blur-xl select-none">
      <div>
        <div
          className={`border-b border-black/[0.06] dark:border-white/[0.08] px-4 py-3.5 flex items-center gap-3 ${
            collapsed ? 'justify-center px-2' : ''
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[#0071E3] dark:text-[#0A84FF]">
            <UserCircle2 className="w-5 h-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                {isOwnerMode ? 'Administrador' : 'Cajero'}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOwnerMode ? 'bg-[#0071E3] dark:bg-[#0A84FF]' : 'bg-[#34C759]'
                  }`}
                />
                {isOwnerMode ? 'Modo Dueño' : 'Cobro Rápido'}
              </div>
            </div>
          )}
        </div>

        <nav className="p-2.5 space-y-1">
          {isOwnerMode && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              title="Resumen"
              className={navBtnClass(tab === 'dashboard')}
            >
              <Home className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">Resumen</span>}
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('pos')}
            title="Caja / Cobrar (F1)"
            className={navBtnClass(tab === 'pos')}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Caja / Cobrar</span>}
          </button>

          {isOwnerMode ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('catalog')}
                title="Catálogo de Precios (F2)"
                className={navBtnClass(tab === 'catalog')}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Catálogo de Precios</span>}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('reports')}
                title="Cierre y Reportes (F4)"
                className={navBtnClass(tab === 'reports')}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Cierre y Reportes</span>}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('settings')}
                title="Mi Negocio y PIN (F5)"
                className={navBtnClass(tab === 'settings')}
              >
                <Settings className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">Mi Negocio y PIN</span>}
              </button>

              {!collapsed && (
                <div className="px-3 pt-4 pb-1 text-[11px] font-medium text-[#86868B] dark:text-[#8E8E93]">
                  Herramientas
                </div>
              )}

              <a
                href={`/api/export/report?from=${encodeURIComponent(todayIso)}&to=${encodeURIComponent(todayIso)}`}
                title="Exportar Cierre de Hoy (.xlsx)"
                className={toolLinkClass}
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0 text-[#34C759]" />
                {!collapsed && <span className="truncate">Exportar Cierre Hoy</span>}
              </a>

              <a
                href="/api/export/catalog"
                title="Exportar Lista de Precios (.xlsx)"
                className={toolLinkClass}
              >
                <Download className="w-4 h-4 shrink-0 text-[#0071E3] dark:text-[#0A84FF]" />
                {!collapsed && <span className="truncate">Lista de Precios</span>}
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenUnlockPin}
              title="Entrar a Modo Dueño"
              className={navBtnClass(false)}
            >
              <Lock className="w-4 h-4 shrink-0 text-[#0071E3] dark:text-[#0A84FF]" />
              {!collapsed && <span className="truncate">Modo Dueño (PIN)</span>}
            </button>
          )}
        </nav>
      </div>

      <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-2.5 space-y-1.5">
        {isOwnerMode ? (
          <button
            type="button"
            onClick={onExitOwner}
            title="Volver a Cobro Rápido"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] px-3 py-2 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] transition"
          >
            <Unlock className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
            {!collapsed && <span>Volver a Caja</span>}
          </button>
        ) : (
          !collapsed && (
            <div className="py-1 text-center text-[11px] text-[#86868B] dark:text-[#8E8E93] leading-snug">
              Caja Express · POS Local
              <div className="text-[10px]">100% sin internet</div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
