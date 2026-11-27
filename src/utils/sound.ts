const MUTE_KEY = 'caja_express_sound_muted';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainVal = 0.08
) {
  if (isSoundMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.01);
}

export function playScanOk(): void {
  playTone(920, 0, 0.07, 'sine', 0.09);
  playTone(1240, 0.06, 0.08, 'sine', 0.08);
}

export function playError(): void {
  playTone(230, 0, 0.12, 'sawtooth', 0.07);
  playTone(180, 0.14, 0.16, 'sawtooth', 0.07);
}

export function playSaleComplete(): void {
  playTone(523.25, 0, 0.09, 'triangle', 0.09);
  playTone(659.25, 0.08, 0.09, 'triangle', 0.09);
  playTone(783.99, 0.16, 0.16, 'triangle', 0.1);
}
