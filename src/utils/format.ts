export function formatCOP(value: number | null | undefined): string {
  const num = Math.round(Number(value) || 0);
  const abs = Math.abs(num).toLocaleString('es-CO');
  return num < 0 ? `-$${abs}` : `$${abs}`;
}

export function formatThousands(digits: string): string {
  const clean = digits.replace(/[^\d]/g, '');
  if (!clean) return '';
  return Number(clean).toLocaleString('es-CO');
}

export function getTodayLocalStr(): string {
  return getOffsetLocalStr(0);
}

export function getOffsetLocalStr(daysDelta: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysDelta);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getMonthStartLocalStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
}

export function formatTimeShort(isoLocal: string | null | undefined): string {
  if (!isoLocal) return '';
  if (isoLocal.length >= 16) return isoLocal.slice(11, 16);
  return isoLocal;
}

export function formatDateTimeReadable(isoLocal: string | null | undefined): string {
  if (!isoLocal) return '';
  return isoLocal.replace('T', ' ');
}

export function parseIntegerDigits(raw: string): number {
  const clean = raw.replace(/[^\d]/g, '');
  return clean ? parseInt(clean, 10) : 0;
}

export function normalizeText(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[._&/-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeScannedCode(raw: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^(https?)[Ññ]--/i, (_, proto) => `${proto.toLowerCase()}://`);
}

export function looksLikeBarcodeOrQr(input: string): boolean {
  const val = input.trim();
  if (!val) return false;
  if (/^https?(?::\/\/|[Ññ]--)/i.test(val)) return true;
  if (/^\d{7,}$/.test(val)) return true;
  if (!/\s/.test(val) && /\d/.test(val) && val.length >= 6 && /[-_/?=]/.test(val)) return true;
  return false;
}
