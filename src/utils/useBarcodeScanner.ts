import { useEffect, useRef } from 'react';

interface UseBarcodeScannerOptions {
  enabled: boolean;
  onScan: (code: string) => void;
  minLength?: number;
  maxIntervalMs?: number;
}

interface BurstState {
  target: HTMLInputElement | null;
  preBurstValue: string;
  chars: { ch: string; ts: number }[];
  lastTs: number;
}

export function useBarcodeScanner({
  enabled,
  onScan,
  minLength = 3,
  maxIntervalMs = 130,
}: UseBarcodeScannerOptions): void {
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const globalBufferRef = useRef('');
  const globalLastTimeRef = useRef(0);
  const safeBurstRef = useRef<BurstState>({
    target: null,
    preBurstValue: '',
    chars: [],
    lastTs: 0,
  });

  useEffect(() => {
    if (!enabled) {
      globalBufferRef.current = '';
      safeBurstRef.current = { target: null, preBurstValue: '', chars: [], lastTs: 0 };
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const target = e.target as HTMLElement | null;
      const now = Date.now();

      if (target) {
        const isSafeInput =
          target instanceof HTMLInputElement && target.dataset.scannerSafe === 'true';

        if (isSafeInput) {
          const burst = safeBurstRef.current;
          if (burst.target !== target || now - burst.lastTs > maxIntervalMs) {
            burst.target = target;
            burst.preBurstValue = target.value;
            burst.chars = [];
          }
          burst.lastTs = now;

          if (e.key === 'Enter') {
            const code = burst.chars.map((c) => c.ch).join('').trim();
            const chars = burst.chars;
            const prevVal = burst.preBurstValue;
            burst.chars = [];
            burst.target = null;

            if (chars.length >= 8) {
              const span = chars[chars.length - 1].ts - chars[0].ts;
              const avgInterval = span / Math.max(1, chars.length - 1);
              if (avgInterval < 65 || /^https?(?::\/\/|[Ññ]--)/i.test(code)) {
                e.preventDefault();
                const setter = Object.getOwnPropertyDescriptor(
                  HTMLInputElement.prototype,
                  'value'
                )?.set;
                setter?.call(target, prevVal);
                target.dispatchEvent(new Event('input', { bubbles: true }));
                onScanRef.current(code);
              }
            }
            return;
          }

          if (e.key.length === 1) {
            burst.chars.push({ ch: e.key, ts: now });
          }
          return;
        }

        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (now - globalLastTimeRef.current > maxIntervalMs) {
        globalBufferRef.current = '';
      }
      globalLastTimeRef.current = now;

      if (e.key === 'Enter') {
        const code = globalBufferRef.current.trim();
        globalBufferRef.current = '';
        if (code.length >= minLength) {
          e.preventDefault();
          onScanRef.current(code);
        }
        return;
      }

      if (e.key.length === 1) {
        globalBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [enabled, minLength, maxIntervalMs]);
}
