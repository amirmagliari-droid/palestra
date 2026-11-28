import { useSyncExternalStore } from 'react';
import * as db from './db';
import { ESERCIZI_BASE, PROGRAMMA_UPPER_LOWER, SCHEDE_ESEMPIO } from './base';
import type { Allenamento, Backup, Esercizio, Foto, Impostazioni, Misura, Scheda, Traguardo, VoceAllenamento } from './tipi';
import { uid } from './util';

export interface Stato {
  pronto: boolean;
  esercizi: Esercizio[];
  schede: Scheda[];
  allenamenti: Allenamento[];
  corpo: Misura[];
  impostazioni: Impostazioni;
  traguardi: Traguardo[];
  avviso: { testo: string; errore?: boolean; n: number } | null;
}

const IMPOSTAZIONI: Impostazioni = { id: 'impostazioni', recupero: 90, suono: true, schermoAcceso: true };

let stato: Stato = {
  pronto: false, esercizi: [], schede: [], allenamenti: [], corpo: [], impostazioni: IMPOSTAZIONI, traguardi: [], avviso: null,
};
const ascoltatori = new Set<() => void>();

function aggiorna(parte: Partial<Stato>) {
  stato = { ...stato, ...parte };
  ascoltatori.forEach((f) => f());
}

export function useStato(): Stato {
  return useSyncExternalStore(
    (f) => { ascoltatori.add(f); return () => ascoltatori.delete(f); },
    () => stato,
  );
}
export const leggiStato = () => stato;

let timerAvviso: number | undefined;
export function avvisa(testo: string, errore = false) {
  aggiorna({ avviso: { testo, errore, n: (stato.avviso?.n ?? 0) + 1 } });
  clearTimeout(timerAvviso);
  timerAvviso = window.setTimeout(() => aggiorna({ avviso: null }), errore ? 6000 : 2600);
}

/** Scrive sul telefono; se fallisce lo dice invece di perdere i dati in silenzio. */
function scrivi(p: Promise<void>) {
  p.catch((e) => avvisa(`Non sono riuscito a salvare: ${e?.message ?? e}`, true));
}

const perOrdine = (a: Scheda, b: Scheda) => a.ordine - b.ordine;
const perData = (a: Allenamento, b: Allenamento) => b.inizio - a.inizio;

export async function carica() {
  try {
    const [esercizi, schede, allenamenti, corpo, imp, traguardi] = await Promise.all([
      db.tutti<Esercizio>('esercizi'),
      db.tutti<Scheda>('schede'),
      db.tutti<Allenamento>('allenamenti'),
      db.tutti<Misura>('corpo'),
      db.tutti<Impostazioni>('impostazioni'),
      db.tutti<Traguardo>('traguardi'),
    ]);
    // Aggiunge gli esercizi di base che mancano (anche quelli arrivati con un aggiornamento).
    const mancanti = ESERCIZI_BASE.filter((b) => !esercizi.some((e) => e.id === b.id));
    const eser = [...esercizi, ...mancanti];
    await Promise.all(mancanti.map((e) => db.salva('esercizi', e)));
    // Aggiunge i carichi di partenza alle schede del programma già caricate senza kg.
    const schedeAgg = schede.map((sc) => {
      const prog = PROGRAMMA_UPPER_LOWER.find((x) => x.id === sc.id);
      if (!prog) return sc;
      let cambiata = false;
      const voci = sc.voci.map((v) => {
        const pv = prog.voci.find((x) => x.esercizioId === v.esercizioId);
        if (v.kg == null && pv?.kg != null) { cambiata = true; return { ...v, kg: pv.kg }; }
        return v;
      });
      if (!cambiata) return sc;
      const nuova = { ...sc, voci };
      void db.salva('schede', nuova);
      return nuova;
    });
    aggiorna({
      pronto: true,
      esercizi: eser,
      schede: schedeAgg.sort(perOrdine),
      allenamenti: allenamenti.sort(perData),
      corpo: corpo.sort((a, b) => b.data.localeCompare(a.data)),
      impostazioni: { ...IMPOSTAZIONI, ...imp[0] },
      traguardi: traguardi.sort((a, b) => a.creato - b.creato),
    });
    // Chiede a Safari di non cancellare i dati quando manca spazio.
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) {
    aggiorna({ pronto: true });
    avvisa(`Non riesco ad aprire i dati: ${(e as Error)?.message ?? e}`, true);
  }
}

// ── Esercizi ──
export function salvaEsercizio(e: Esercizio) {
  const esiste = stato.esercizi.some((x) => x.id === e.id);
  aggiorna({ esercizi: esiste ? stato.esercizi.map((x) => (x.id === e.id ? e : x)) : [...stato.esercizi, e] });
  scrivi(db.salva('esercizi', e));
}
export function esercizioUsato(id: string): boolean {
  return stato.allenamenti.some((a) => a.voci.some((v) => v.esercizioId === id))
    || stato.schede.some((s) => s.voci.some((v) => v.esercizioId === id));
}
export function eliminaEsercizio(id: string) {
  aggiorna({ esercizi: stato.esercizi.filter((x) => x.id !== id) });
  scrivi(db.elimina('esercizi', id));
}
export function nomeEsercizio(id: string): string {
  return stato.esercizi.find((e) => e.id === id)?.nome ?? 'Esercizio eliminato';
}

// ── Schede ──
export function salvaScheda(s: Scheda) {
  const esiste = stato.schede.some((x) => x.id === s.id);
  const schede = esiste ? stato.schede.map((x) => (x.id === s.id ? s : x)) : [...stato.schede, s];
  aggiorna({ schede: schede.sort(perOrdine) });
  scrivi(db.salva('schede', s));
}
export function eliminaScheda(id: string) {
  aggiorna({ schede: stato.schede.filter((x) => x.id !== id) });
  scrivi(db.elimina('schede', id));
}
export function caricaEsempio() {
  const base = stato.schede.length;
  for (const s of SCHEDE_ESEMPIO) {
    if (stato.schede.some((x) => x.id === s.id)) continue;
    salvaScheda({ ...s, ordine: base + s.ordine });
  }
}

/** Carica il programma Upper/Lower e toglie le schede d'esempio Push/Pull/Legs. */
export function caricaProgramma() {
  for (const s of stato.schede.filter((x) => x.id.startsWith('esempio-'))) eliminaScheda(s.id);
  PROGRAMMA_UPPER_LOWER.forEach((s, i) => {
    if (!stato.schede.some((x) => x.id === s.id)) salvaScheda({ ...s, ordine: i });
  });
}

// ── Traguardi ──
export function salvaTraguardo(t: Traguardo) {
  const esiste = stato.traguardi.some((x) => x.id === t.id);
  aggiorna({ traguardi: esiste ? stato.traguardi.map((x) => (x.id === t.id ? t : x)) : [...stato.traguardi, t] });
  scrivi(db.salva('traguardi', t));
}
export function eliminaTraguardo(id: string) {
  aggiorna({ traguardi: stato.traguardi.filter((x) => x.id !== id) });
  scrivi(db.elimina('traguardi', id));
}

// ── Allenamenti ──
export const allenamentoAttivo = () => stato.allenamenti.find((a) => !a.fine);

export function iniziaAllenamento(da?: Scheda | Allenamento): Allenamento {
  let voci: VoceAllenamento[] = [];
  if (da && 'ordine' in da) {
    voci = da.voci.map((v) => ({
      id: uid(), esercizioId: v.esercizioId, recupero: v.recupero, obiettivo: v.ripetizioni,
      ...(v.riscaldamento ? { riscaldamento: v.riscaldamento } : {}),
      ...(v.nota ? { nota: v.nota } : {}),
      ...(v.kg != null ? { kg: v.kg } : {}),
      // Le serie allenanti partono già con il carico di lavoro della scheda.
      serie: Array.from({ length: Math.max(1, v.serie) }, () => ({ kg: v.kg ?? null, reps: null, fatta: false })),
    }));
  } else if (da) {
    voci = da.voci.map((v) => ({
      id: uid(), esercizioId: v.esercizioId, recupero: v.recupero, obiettivo: v.obiettivo,
      riscaldamento: v.riscaldamento, nota: v.nota, kg: v.serie.find((x) => x.kg != null)?.kg ?? v.kg,
      serie: v.serie.map(() => ({ kg: null, reps: null, fatta: false })),
    }));
  }
  const a: Allenamento = {
    id: uid(),
    nome: da ? da.nome : 'Allenamento libero',
    schedaId: da && 'ordine' in da ? da.id : (da as Allenamento | undefined)?.schedaId,
    inizio: Date.now(),
    voci,
  };
  aggiorna({ allenamenti: [a, ...stato.allenamenti] });
  scrivi(db.salva('allenamenti', a));
  return a;
}

export function salvaAllenamento(a: Allenamento) {
  aggiorna({ allenamenti: stato.allenamenti.map((x) => (x.id === a.id ? a : x)).sort(perData) });
  scrivi(db.salva('allenamenti', a));
}

/** A fine allenamento il carico delle schede diventa quello usato nelle serie allenanti. */
export function aggiornaCarichiSchede(a: Allenamento) {
  if (!a.schedaId) return;
  const sc = stato.schede.find((x) => x.id === a.schedaId);
  if (!sc) return;
  let cambiata = false;
  const voci = sc.voci.map((v) => {
    const fatte = a.voci.filter((x) => x.esercizioId === v.esercizioId).flatMap((x) => x.serie.filter((s) => s.fatta && s.kg != null));
    if (!fatte.length) return v;
    const kgUsati = Math.max(...fatte.map((s) => s.kg ?? 0));
    if (kgUsati === v.kg) return v;
    cambiata = true;
    return { ...v, kg: kgUsati };
  });
  if (cambiata) salvaScheda({ ...sc, voci });
}

export function eliminaAllenamento(id: string) {
  aggiorna({ allenamenti: stato.allenamenti.filter((x) => x.id !== id) });
  scrivi(db.elimina('allenamenti', id));
}

// ── Corpo ──
export function salvaMisura(m: Misura) {
  const corpo = [m, ...stato.corpo.filter((x) => x.id !== m.id)].sort((a, b) => b.data.localeCompare(a.data));
  aggiorna({ corpo });
  scrivi(db.salva('corpo', m));
}
export function eliminaMisura(id: string) {
  aggiorna({ corpo: stato.corpo.filter((x) => x.id !== id) });
  scrivi(db.elimina('corpo', id));
}

// ── Impostazioni ──
export function salvaImpostazioni(parte: Partial<Impostazioni>) {
  const imp = { ...stato.impostazioni, ...parte, id: 'impostazioni' as const };
  aggiorna({ impostazioni: imp });
  scrivi(db.salva('impostazioni', imp));
}

// ── Backup ──
export async function creaBackup(): Promise<Backup> {
  const foto = await db.tutti<Foto>('foto');
  return {
    app: 'palestra', versione: 1, creato: Date.now(),
    esercizi: stato.esercizi, schede: stato.schede, allenamenti: stato.allenamenti,
    corpo: stato.corpo, foto, impostazioni: [stato.impostazioni], traguardi: stato.traguardi,
  };
}

export function controllaBackup(x: unknown): Backup {
  const b = x as Partial<Backup>;
  if (!b || b.app !== 'palestra' || b.versione !== 1) throw new Error('Questo file non è un backup di Palestra.');
  for (const c of ['esercizi', 'schede', 'allenamenti', 'corpo', 'foto', 'impostazioni'] as const) {
    if (!Array.isArray(b[c])) throw new Error(`Nel backup manca «${c}».`);
    if (!(b[c] as { id?: unknown }[]).every((v) => v && typeof v.id === 'string')) throw new Error(`Dati non validi in «${c}».`);
  }
  if (b.traguardi != null && !Array.isArray(b.traguardi)) throw new Error('Dati non validi in «traguardi».');
  return b as Backup;
}

export async function ripristina(b: Backup) {
  await db.sostituisci({
    esercizi: b.esercizi, schede: b.schede, allenamenti: b.allenamenti,
    corpo: b.corpo, foto: b.foto, impostazioni: b.impostazioni, traguardi: b.traguardi ?? [],
  });
  await carica();
}

export async function cancellaTutto() {
  await db.sostituisci({ esercizi: [], schede: [], allenamenti: [], corpo: [], foto: [], impostazioni: [], traguardi: [] });
  await carica();
}
