// Obiettivi: valore attuale, proposte automatiche dal tuo profilo e controllo dei traguardi raggiunti.
import type { Stato } from './store';
import type { Traguardo } from './tipi';
import { analizza, MISURE_CORPO, type ChiaveMisura } from './fisico';
import { e1rm, inizioSettimana, oggiISO, serieValida, uid } from './util';

/** Esercizi principali del programma su cui ha senso fissare un massimale. */
export const ALZATE_PRINCIPALI = ['panca-inclinata-mp', 'lat-machine', 'military-mp', 'rematore-petto-appoggio', 'hack-squat', 'stacco-rumeno'];

export function migliorE1rm(esercizioId: string, s: Stato): number | undefined {
  let max = 0;
  for (const a of s.allenamenti) {
    if (!a.fine) continue;
    for (const v of a.voci) if (v.esercizioId === esercizioId) for (const x of v.serie) if (serieValida(x)) max = Math.max(max, e1rm(x.kg ?? 0, x.reps ?? 0));
  }
  return max || undefined;
}

/** Settimane consecutive (fino a questa o alla scorsa) con almeno `n` allenamenti. */
export function settimanePiene(s: Stato, n: number): number {
  const conta = new Map<number, number>();
  for (const a of s.allenamenti) if (a.fine) conta.set(inizioSettimana(a.inizio), (conta.get(inizioSettimana(a.inizio)) ?? 0) + 1);
  let w = inizioSettimana(Date.now());
  if ((conta.get(w) ?? 0) < n) w = inizioSettimana(w - 86400000);
  let k = 0;
  while ((conta.get(w) ?? 0) >= n) { k++; w = inizioSettimana(w - 86400000); }
  return k;
}

function mediaProteine(s: Stato): number | undefined {
  const da = oggiISO(new Date(Date.now() - 7 * 86400000));
  const giorni = s.corpo.filter((m) => m.data > da && m.proteine);
  if (giorni.length < 3) return undefined;
  return giorni.reduce((n, m) => n + (m.proteine ?? 0), 0) / giorni.length;
}

export function valoreAttuale(t: Traguardo, s: Stato): number | undefined {
  const an = analizza(s.impostazioni.profilo, s.corpo);
  switch (t.tipo) {
    case 'peso': return an.peso;
    case 'misura': return an.ultimo[t.chiave as ChiaveMisura]?.valore;
    case 'massimale': return t.chiave ? migliorE1rm(t.chiave, s) : undefined;
    case 'adone': return an.adone;
    case 'ffmi': return an.ffmiNorm;
    case 'costanza': return settimanePiene(s, s.impostazioni.profilo?.giorni ?? 4);
    case 'proteine': return mediaProteine(s);
  }
}

export function avanzamento(t: Traguardo, attuale: number | undefined): number {
  if (attuale == null) return 0;
  if (t.meta === t.partenza) return attuale >= t.meta ? 1 : 0;
  return Math.max(0, Math.min(1, (attuale - t.partenza) / (t.meta - t.partenza)));
}

const arrotonda = (v: number, passo: number) => Math.ceil(v / passo - 1e-9) * passo;

function crea(tipo: Traguardo['tipo'], titolo: string, unita: string, partenza: number, meta: number, chiave?: string): Traguardo {
  return { id: uid(), tipo, chiave, titolo, unita, partenza, meta, creato: Date.now(), auto: true };
}

/** Il passo successivo dopo un traguardo raggiunto. */
export function prossimo(t: Traguardo, attuale: number, s: Stato): Traguardo | null {
  switch (t.tipo) {
    case 'peso': return crea('peso', 'Peso', 'kg', attuale, arrotonda(attuale + 2, 0.5));
    case 'misura': {
      const passo = t.chiave === 'braccio' || t.chiave === 'avambraccio' || t.chiave === 'polpaccio' ? 1 : 2;
      return crea('misura', t.titolo, 'cm', attuale, arrotonda(attuale + passo, 0.5), t.chiave);
    }
    case 'massimale': return crea('massimale', t.titolo, 'kg', attuale, arrotonda(attuale * 1.05, 2.5), t.chiave);
    case 'adone': return attuale >= 1.618 ? null : crea('adone', t.titolo, '', attuale, Math.min(1.618, Math.round((attuale + 0.03) * 100) / 100));
    case 'ffmi': return crea('ffmi', t.titolo, '', attuale, Math.round((attuale + 0.5) * 10) / 10);
    case 'costanza': return crea('costanza', t.titolo, 'settimane', attuale, attuale + 4);
    case 'proteine': { void s; return null; }
  }
}

/** Obiettivi proposti in base ai tuoi dati (non salvati finché non li accetti). */
export function proponi(s: Stato): Traguardo[] {
  const an = analizza(s.impostazioni.profilo, s.corpo);
  const nomi = (id: string) => s.esercizi.find((e) => e.id === id)?.nome ?? id;
  const out: Traguardo[] = [];
  if (an.peso) out.push(crea('peso', 'Peso', 'kg', an.peso, arrotonda(an.peso + 2, 0.5)));
  for (const k of ['braccio', 'spalle', 'petto'] as ChiaveMisura[]) {
    const v = an.ultimo[k]?.valore;
    if (v) out.push(crea('misura', MISURE_CORPO.find((m) => m.chiave === k)!.nome, 'cm', v, arrotonda(v + (k === 'braccio' ? 1 : 2), 0.5), k));
  }
  if (an.adone && an.adone < 1.618) out.push(crea('adone', 'Rapporto spalle/vita', '', an.adone, Math.min(1.618, Math.round((an.adone + 0.03) * 100) / 100)));
  if (an.ffmiNorm) out.push(crea('ffmi', 'FFMI (muscolo per altezza)', '', an.ffmiNorm, Math.round((an.ffmiNorm + 0.5) * 10) / 10));
  for (const id of ALZATE_PRINCIPALI) {
    const best = migliorE1rm(id, s);
    if (best) out.push(crea('massimale', nomi(id), 'kg', best, arrotonda(best * 1.05, 2.5), id));
  }
  const giorni = s.impostazioni.profilo?.giorni ?? 4;
  out.push(crea('costanza', `${giorni} allenamenti a settimana`, 'settimane', settimanePiene(s, giorni), Math.max(4, settimanePiene(s, giorni) + 4)));
  if (an.proteine) out.push(crea('proteine', 'Proteine (media 7 giorni)', 'g', mediaProteine(s) ?? 0, an.proteine));
  // Niente doppioni di quelli già attivi.
  return out.filter((p) => !s.traguardi.some((t) => !t.raggiunto && t.tipo === p.tipo && t.chiave === p.chiave));
}

/** Traguardi appena superati: li segna e (se automatici) prepara il successivo. */
export function controlla(s: Stato): { raggiunti: Traguardo[]; nuovi: Traguardo[] } {
  const raggiunti: Traguardo[] = [];
  const nuovi: Traguardo[] = [];
  for (const t of s.traguardi) {
    if (t.raggiunto) continue;
    const v = valoreAttuale(t, s);
    if (v == null || v < t.meta) continue;
    raggiunti.push({ ...t, raggiunto: Date.now() });
    if (t.auto) {
      const n = prossimo(t, v, s);
      if (n) nuovi.push(n);
    }
  }
  return { raggiunti, nuovi };
}
