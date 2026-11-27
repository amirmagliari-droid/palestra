import { useSyncExternalStore } from 'react';

// Timer di recupero: si basa sull'ora di fine, quindi resta giusto anche se lo schermo si spegne.
export interface StatoTimer {
  fine: number | null;
  totale: number;
  etichetta?: string;
}

let t: StatoTimer = leggiSalvato();
const ascoltatori = new Set<() => void>();

function leggiSalvato(): StatoTimer {
  try {
    const s = JSON.parse(localStorage.getItem('palestra-timer') ?? 'null') as StatoTimer | null;
    if (s && s.fine && s.fine > Date.now() - 5000) return s;
  } catch { /* niente */ }
  return { fine: null, totale: 0 };
}

function imposta(nuovo: StatoTimer) {
  t = nuovo;
  try { localStorage.setItem('palestra-timer', JSON.stringify(t)); } catch { /* niente */ }
  ascoltatori.forEach((f) => f());
}

export function useTimer(): StatoTimer {
  return useSyncExternalStore((f) => { ascoltatori.add(f); return () => ascoltatori.delete(f); }, () => t);
}

export function avviaTimer(secondi: number, etichetta?: string) {
  sbloccaAudio();
  imposta({ fine: Date.now() + secondi * 1000, totale: secondi, etichetta });
}

export function cambiaTimer(secondi: number) {
  if (!t.fine) return;
  const fine = Math.max(Date.now(), t.fine + secondi * 1000);
  imposta({ ...t, fine, totale: Math.max(1, t.totale + secondi) });
}

export function fermaTimer() {
  imposta({ fine: null, totale: 0 });
}

// ── Suono ──
let ctx: AudioContext | null = null;

/** Va chiamata dentro un tocco dell'utente: iOS sblocca l'audio solo così. */
export function sbloccaAudio() {
  try {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new C();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* audio non disponibile */ }
}

export function suona() {
  if (!ctx) return;
  const ora = ctx.currentTime;
  [0, 0.22, 0.44].forEach((ritardo, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, ora + ritardo);
    g.gain.exponentialRampToValueAtTime(0.5, ora + ritardo + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ora + ritardo + (i === 2 ? 0.4 : 0.16));
    o.connect(g).connect(ctx!.destination);
    o.start(ora + ritardo);
    o.stop(ora + ritardo + 0.45);
  });
}
