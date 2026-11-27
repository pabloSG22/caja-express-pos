export interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  msg: string;
}

export function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const dotColor =
          t.type === 'success'
            ? 'bg-[#34C759]'
            : t.type === 'error'
              ? 'bg-[#FF3B30]'
              : 'bg-[#0071E3] dark:bg-[#0A84FF]';
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white/95 dark:bg-[#1C1C1E]/95 px-4 py-3 text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] shadow-[0_8px_28px_rgba(0,0,0,0.12)] backdrop-blur-xl"
          >
            <span className={`h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
            <span className="leading-snug">{t.msg}</span>
          </div>
        );
      })}
    </div>
  );
}
