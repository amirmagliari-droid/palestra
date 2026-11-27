import type { Allenamento, Esercizio, Gruppo, Scheda, Serie } from './tipi';
import { e1rm, inizioSettimana, serieValida, volumeAllenamento } from './util';

const finiti = (tutti: Allenamento[]) => tutti.filter((a) => a.fine);

/** Le serie fatte l'ultima volta per un esercizio (prima dell'allenamento indicato). */
export function ultimaVolta(esercizioId: string, tutti: Allenamento[], escludi?: string): { serie: Serie[]; data: number } | null {
  for (const a of finiti(tutti)) {
    if (a.id === escludi) continue;
    const serie = a.voci.filter((v) => v.esercizioId === esercizioId).flatMap((v) => v.serie.filter(serieValida));
    if (serie.length) return { serie, data: a.inizio };
  }
  return null;
}

export interface Sessione {
  id: string;
  data: number;
  serie: Serie[];
  migliorE1rm: number;
  maxKg: number;
  maxReps: number;
  volume: number;
}

/** Ogni allenamento in cui compare l'esercizio, dal più vecchio al più recente. */
export function storicoEsercizio(esercizioId: string, tutti: Allenamento[]): Sessione[] {
  const out: Sessione[] = [];
  for (const a of finiti(tutti)) {
    const serie = a.voci.filter((v) => v.esercizioId === esercizioId).flatMap((v) => v.serie.filter(serieValida));
    if (!serie.length) continue;
    out.push({
      id: a.id,
      data: a.inizio,
      serie,
      migliorE1rm: Math.max(...serie.map((s) => e1rm(s.kg ?? 0, s.reps ?? 0))),
      maxKg: Math.max(...serie.map((s) => s.kg ?? 0)),
      maxReps: Math.max(...serie.map((s) => s.reps ?? 0)),
      volume: serie.reduce((n, s) => n + (s.kg ?? 0) * (s.reps ?? 0), 0),
    });
  }
  return out.reverse();
}

export interface Record {
  esercizioId: string;
  tipo: 'kg' | 'e1rm' | 'reps';
  valore: number;
  prima: number;
}

/** Record battuti in questo allenamento rispetto a tutti quelli precedenti. */
export function recordNuovi(a: Allenamento, tutti: Allenamento[], esercizi: Esercizio[]): Record[] {
  const out: Record[] = [];
  const ids = [...new Set(a.voci.map((v) => v.esercizioId))];
  for (const id of ids) {
    const qui = a.voci.filter((v) => v.esercizioId === id).flatMap((v) => v.serie.filter(serieValida));
    if (!qui.length) continue;
    const prima = finiti(tutti).filter((x) => x.id !== a.id && x.inizio < a.inizio)
      .flatMap((x) => x.voci.filter((v) => v.esercizioId === id).flatMap((v) => v.serie.filter(serieValida)));
    if (!prima.length) continue;
    const libero = esercizi.find((e) => e.id === id)?.corpoLibero;
    const maxKgQui = Math.max(...qui.map((s) => s.kg ?? 0));
    const maxKgPrima = Math.max(...prima.map((s) => s.kg ?? 0));
    if (libero && maxKgQui === 0) {
      const r = Math.max(...qui.map((s) => s.reps ?? 0));
      const rp = Math.max(...prima.filter((s) => !s.kg).map((s) => s.reps ?? 0), 0);
      if (r > rp) out.push({ esercizioId: id, tipo: 'reps', valore: r, prima: rp });
      continue;
    }
    const eQui = Math.max(...qui.map((s) => e1rm(s.kg ?? 0, s.reps ?? 0)));
    const ePrima = Math.max(...prima.map((s) => e1rm(s.kg ?? 0, s.reps ?? 0)));
    if (maxKgQui > maxKgPrima) out.push({ esercizioId: id, tipo: 'kg', valore: maxKgQui, prima: maxKgPrima });
    else if (eQui > ePrima + 0.01) out.push({ esercizioId: id, tipo: 'e1rm', valore: eQui, prima: ePrima });
  }
  return out;
}

/** Settimane consecutive (fino a questa o alla scorsa) con almeno un allenamento. */
export function settimaneDiFila(tutti: Allenamento[]): number {
  const settimane = new Set(finiti(tutti).map((a) => inizioSettimana(a.inizio)));
  let s = inizioSettimana(Date.now());
  if (!settimane.has(s)) s = inizioSettimana(s - 86400000);
  let n = 0;
  while (settimane.has(s)) {
    n++;
    s = inizioSettimana(s - 86400000);
  }
  return n;
}

/** La scheda che viene dopo l'ultima fatta, a rotazione. */
export function prossimaScheda(schede: Scheda[], tutti: Allenamento[]): Scheda | undefined {
  if (!schede.length) return undefined;
  const ultima = finiti(tutti).find((a) => a.schedaId && schede.some((s) => s.id === a.schedaId));
  if (!ultima) return schede[0];
  const i = schede.findIndex((s) => s.id === ultima.schedaId);
  return schede[(i + 1) % schede.length];
}

/** Volume e numero di allenamenti per ognuna delle ultime n settimane. */
export function perSettimana(tutti: Allenamento[], n: number) {
  const ora = inizioSettimana(Date.now());
  const out: { inizio: number; volume: number; allenamenti: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(ora);
    d.setDate(d.getDate() - i * 7);
    out.push({ inizio: d.getTime(), volume: 0, allenamenti: 0 });
  }
  for (const a of finiti(tutti)) {
    const w = out.find((x) => x.inizio === inizioSettimana(a.inizio));
    if (!w) continue;
    w.volume += volumeAllenamento(a);
    w.allenamenti++;
  }
  return out;
}

/** Serie fatte per gruppo muscolare negli ultimi giorni. */
export function seriePerGruppo(tutti: Allenamento[], esercizi: Esercizio[], giorni: number): { gruppo: Gruppo; serie: number }[] {
  const da = Date.now() - giorni * 86400000;
  const m = new Map<Gruppo, number>();
  for (const a of finiti(tutti)) {
    if (a.inizio < da) continue;
    for (const v of a.voci) {
      const g = esercizi.find((e) => e.id === v.esercizioId)?.gruppo ?? 'Altro';
      m.set(g, (m.get(g) ?? 0) + v.serie.filter(serieValida).length);
    }
  }
  return [...m.entries()].map(([gruppo, serie]) => ({ gruppo, serie })).filter((x) => x.serie > 0).sort((a, b) => b.serie - a.serie);
}

/** Media mobile su `giorni` giorni (per il peso). */
export function mediaMobile(punti: { x: number; y: number }[], giorni: number) {
  return punti.map((p) => {
    const finestra = punti.filter((q) => q.x <= p.x && q.x > p.x - giorni * 86400000);
    return { x: p.x, y: finestra.reduce((n, q) => n + q.y, 0) / finestra.length };
  });
}
