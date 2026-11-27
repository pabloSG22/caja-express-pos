import { useEffect, useState } from 'react';
import { Delete, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { api } from '../api';

interface OwnerPinModalProps {
  mode: 'unlock' | 'change' | null;
  defaultPinActive: boolean;
  onClose: () => void;
  onUnlocked: () => void;
  onPinChanged: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export function OwnerPinModal({
  mode,
  defaultPinActive,
  onClose,
  onUnlocked,
  onPinChanged,
  onNotify,
}: OwnerPinModalProps) {
  const [pin, setPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!mode) return;
    setPin('');
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setError('');
  }, [mode]);

  const submitUnlock = async (pinValue: string) => {
    if (!pinValue.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.verifyPin(pinValue.trim());
      onNotify('success', 'Modo Dueño activado');
      onUnlocked();
    } catch (err) {
      setError((err as Error).message);
      setPin('');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (mode !== 'unlock') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        setPin((prev) => (prev.length < 6 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitUnlock(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, pin, busy]);

  if (!mode) return null;

  const handleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{4,6}$/.test(newPin.trim())) {
      setError('El nuevo PIN debe tener entre 4 y 6 números.');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setError('La confirmación no coincide con el nuevo PIN.');
      return;
    }
    setBusy(true);
    try {
      await api.changePin(currentPin.trim(), newPin.trim());
      onNotify('success', 'PIN de Modo Dueño actualizado correctamente.');
      onPinChanged();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 dark:bg-black/65 p-4 backdrop-blur-md">
      <div className="w-full max-w-sm rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1C1C1E] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF]">
              {mode === 'unlock' ? <Lock className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
            </div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              {mode === 'unlock' ? 'Entrar a Modo Dueño' : 'Cambiar PIN de Dueño'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#86868B] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'unlock' ? (
          <div className="p-5 space-y-4">
            <p className="text-xs text-[#6E6E73] dark:text-[#A1A1A6] text-center leading-relaxed">
              Ingresa la clave numérica para administrar el catálogo, reportes de cierre y ajustes.
            </p>

            {defaultPinActive && (
              <div className="rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2 text-center text-xs text-[#6E6E73] dark:text-[#A1A1A6]">
                PIN inicial por defecto: <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">1234</span>
              </div>
            )}

            <div className="rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] py-3 text-center text-2xl font-semibold tracking-[0.4em] text-[#1D1D1F] dark:text-[#F5F5F7] min-h-[3.25rem]">
              {pin ? (
                '•'.repeat(pin.length)
              ) : (
                <span className="text-sm font-medium tracking-normal text-[#86868B]">PIN</span>
              )}
            </div>

            {error && (
              <div className="rounded-xl bg-[#FF3B30]/10 px-3 py-2 text-center text-xs font-medium text-[#D70015] dark:text-[#FF453A]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => setPin((p) => (p.length < 6 ? p + digit : p))}
                  className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#2C2C2E] py-3 text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.06] dark:hover:bg-[#3A3A3C] active:scale-[0.97] transition"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPin((p) => p.slice(0, -1))}
                className="flex items-center justify-center rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#2C2C2E] py-3 text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.06] dark:hover:bg-[#3A3A3C] transition"
                title="Borrar último"
              >
                <Delete className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setPin((p) => (p.length < 6 ? p + '0' : p))}
                className="rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F5F5F7] dark:bg-[#2C2C2E] py-3 text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/[0.06] dark:hover:bg-[#3A3A3C] active:scale-[0.97] transition"
              >
                0
              </button>
              <button
                type="button"
                disabled={busy || pin.length < 4}
                onClick={() => submitUnlock(pin)}
                className="flex items-center justify-center rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-3 text-sm font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] disabled:opacity-40 transition"
              >
                Entrar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleChangeSubmit} className="p-5 space-y-3.5">
            {error && (
              <div className="rounded-xl bg-[#FF3B30]/10 px-3 py-2 text-xs font-medium text-[#D70015] dark:text-[#FF453A]">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                PIN actual
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/[^\d]/g, ''))}
                maxLength={6}
                required
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-base font-semibold tracking-widest text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Nuevo PIN (4 a 6 números)
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/[^\d]/g, ''))}
                maxLength={6}
                required
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-base font-semibold tracking-widest text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                Repetir nuevo PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/[^\d]/g, ''))}
                maxLength={6}
                required
                className="w-full rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3 py-2.5 text-base font-semibold tracking-widest text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0071E3] dark:bg-[#0A84FF] py-2.5 text-sm font-semibold text-white hover:bg-[#0077ED] dark:hover:bg-[#409CFF] disabled:opacity-50 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              {busy ? 'Guardando...' : 'Guardar Nuevo PIN'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
