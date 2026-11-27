/**
 * Normaliza lecturas de pistolas de código de barras / QR (por ejemplo,
 * lectores configurados en teclado inglés sobre Windows en español que
 * envían "httpÑ--" en lugar de "http://") y separa QR+EAN pegados.
 */
export function normalizeScannedCode(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/^(https?)[Ññ]--/i, (_, proto) => `${proto.toLowerCase()}://`);
}

export function extractScanCandidates(raw) {
  const rawTrimmed = String(raw || '').trim();
  if (!rawTrimmed) return [];
  const normalized = normalizeScannedCode(rawTrimmed);
  const seen = new Set();
  const out = [];
  const push = (val) => {
    if (val && !seen.has(val)) {
      seen.add(val);
      out.push(val);
    }
  };

  push(normalized);
  push(rawTrimmed);

  if (/^https?:\/\//i.test(normalized)) {
    const glued = normalized.match(/^(https?:\/\/.+?[a-z])(\d{8,14})$/i);
    if (glued) {
      push(glued[2]);
      push(glued[1]);
    }
  }

  return out;
}
