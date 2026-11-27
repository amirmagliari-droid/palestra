import type { Allenamento, Serie } from './tipi';

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function oggiISO(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const g = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${g}`;
}

export function daISO(s: string): Date {
  const [a, m, g] = s.split('-').map(Number);
  return new Date(a, m - 1, g);
}

const fmtGiorno = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtLungo = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtBreve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });

export const giorno = (d: Date | number) => fmtGiorno.format(d);
export const giornoLungo = (d: Date | number) => fmtLungo.format(d);
export const giornoBreve = (d: Date | number) => fmtBreve.format(d);

export function quantoFa(ts: number): string {
  const giorni = Math.floor((inizioGiorno(Date.now()) - inizioGiorno(ts)) / 86400000);
  if (giorni <= 0) return 'oggi';
  if (giorni === 1) return 'ieri';
  if (giorni < 7) return `${giorni} giorni fa`;
  if (giorni < 14) return '1 settimana fa';
  if (giorni < 60) return `${Math.floor(giorni / 7)} settimane fa`;
  return `${Math.floor(giorni / 30)} mesi fa`;
}

export function inizioGiorno(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Lunedì della settimana che contiene ts, a mezzanotte. */
export function inizioSettimana(ts: number): number {
  const d = new Date(inizioGiorno(ts));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

export function durata(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(min / 60);
  return h ? `${h} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
}

export function orologio(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const fmtNum = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });
const fmtNum2 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
export const num = (n: number) => fmtNum.format(n);
export const kg = (n: number) => fmtNum2.format(n);

/** Volume in forma breve: 12.400 kg → "12,4 t". */
export function tonnellate(kgTot: number): string {
  return kgTot >= 1000 ? `${fmtNum.format(kgTot / 1000)} t` : `${Math.round(kgTot)} kg`;
}

export function leggiNumero(testo: string): number | null {
  const t = testo.trim().replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Massimale stimato (formula di Epley). */
export function e1rm(kgSerie: number, reps: number): number {
  if (reps <= 0) return 0;
  return reps === 1 ? kgSerie : kgSerie * (1 + reps / 30);
}

export const serieValida = (s: Serie) => s.fatta && (s.reps ?? 0) > 0;

export function volumeAllenamento(a: Allenamento): number {
  let tot = 0;
  for (const v of a.voci) for (const s of v.serie) if (serieValida(s)) tot += (s.kg ?? 0) * (s.reps ?? 0);
  return tot;
}

export function serieFatte(a: Allenamento): number {
  return a.voci.reduce((n, v) => n + v.serie.filter(serieValida).length, 0);
}

export function plurale(n: number, uno: string, tanti: string): string {
  return `${n} ${n === 1 ? uno : tanti}`;
}

export function vibra(schema: number | number[]) {
  try { navigator.vibrate?.(schema); } catch { /* non supportato */ }
}
