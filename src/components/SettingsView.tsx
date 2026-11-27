import { useEffect, useState } from 'react';
import { Database, KeyRound, Save, Store } from 'lucide-react';
import { api } from '../api';
import type { PublicSettings } from '../types';

interface SettingsViewProps {
  settings: PublicSettings | null;
  onRefreshSettings: () => Promise<PublicSettings | null>;
  onOpenChangePin: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function SettingsView({
  settings,
  onRefreshSettings,
  onOpenChangePin,
  onNotify,
}: SettingsViewProps) {
  const [businessName, setBusinessName] = useState(
    settings?.business_name || 'Mi Negocio'
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings?.business_name) {
      setBusinessName(settings.business_name);
    }
  }, [settings?.business_name]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      onNotify('error', 'El nombre del negocio no puede estar vacío.');
      return;
    }
    setSaving(true);
    try {
      await api.saveBusinessName(businessName.trim());
      await onRefreshSettings();
      onNotify('success', 'Nombre del negocio actualizado.');
    } catch (err) {
      onNotify('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
          Configuración del Negocio
        </h1>
        <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5">
          Personaliza el nombre visible en reportes Excel, ajusta tu PIN de dueño y descarga respaldos.
        </p>
      </div>

      <form
        onSubmit={handleSaveName}
        className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF]">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Nombre comercial
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              Aparece en la barra superior y en los archivos Excel exportados.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            data-scanner-safe="true"
            type="text"
            maxLength={60}
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Ej. Mi Negocio / Panadería Central"
            className="flex-1 rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3.5 py-2.5 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0077ED] disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Guardando...' : 'Guardar Nombre'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF]">
                <KeyRound className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                PIN de Modo Dueño
              </h2>
            </div>
            <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
              {settings?.default_pin_active
                ? 'Actualmente usas el PIN demo (1234). Puedes cambiarlo cuando quieras.'
                : 'Tienes configurado un PIN personalizado de administrador.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenChangePin}
            className="w-full rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] py-2.5 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.06] dark:hover:bg-[#3A3A3C] transition"
          >
            Cambiar PIN de Dueño
          </button>
        </div>

        <div className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1C1C1E] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#34C759]/12 text-[#248A3D] dark:text-[#30D158]">
                <Database className="w-4 h-4" />
              </div>
              <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Copias de seguridad
              </h2>
            </div>
            <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
              {settings?.backups_count
                ? `${settings.backups_count} ${settings.backups_count === 1 ? 'respaldo automático guardado' : 'respaldos automáticos guardados'} (último: ${settings.last_backup}).`
                : 'Se crea una copia diaria automática al iniciar el programa.'}
            </p>
          </div>
          <a
            href="/api/backup/db"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-2.5 text-xs font-semibold text-white hover:bg-[#0077ED] transition"
          >
            <Database className="w-3.5 h-3.5" />
            Descargar Respaldo (.db)
          </a>
        </div>
      </div>
    </div>
  );
}
