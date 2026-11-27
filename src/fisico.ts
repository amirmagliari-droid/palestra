// Calcoli sul fisico: composizione corporea, proporzioni, potenziale e nutrizione.
// Sono stime con formule note (Mifflin-St Jeor, US Navy, FFMI, Casey Butt): utili per la direzione, non verità assolute.
import type { Misura, Obiettivo, Profilo } from './tipi';
import { daISO } from './util';

export type ChiaveMisura = 'peso' | 'collo' | 'spalle' | 'petto' | 'vita' | 'fianchi' | 'braccio' | 'avambraccio' | 'coscia' | 'polpaccio' | 'bf';

export const MISURE_CORPO: { chiave: ChiaveMisura; nome: string; aiuto: string }[] = [
  { chiave: 'collo', nome: 'Collo', aiuto: 'Sotto il pomo d\'Adamo, metro leggermente inclinato in avanti.' },
  { chiave: 'spalle', nome: 'Spalle', aiuto: 'Giro completo nel punto più largo delle spalle, braccia rilassate.' },
  { chiave: 'petto', nome: 'Petto', aiuto: 'All\'altezza dei capezzoli, a fine espirazione normale.' },
  { chiave: 'vita', nome: 'Vita', aiuto: 'All\'altezza dell\'ombelico, pancia rilassata (non trattenuta).' },
  { chiave: 'fianchi', nome: 'Fianchi', aiuto: 'Nel punto più largo dei glutei.' },
  { chiave: 'braccio', nome: 'Braccio', aiuto: 'Bicipite contratto, nel punto più grosso.' },
  { chiave: 'avambraccio', nome: 'Avambraccio', aiuto: 'Pugno chiuso, nel punto più grosso.' },
  { chiave: 'coscia', nome: 'Coscia', aiuto: 'A metà tra anca e ginocchio, in piedi e rilassato.' },
  { chiave: 'polpaccio', nome: 'Polpaccio', aiuto: 'Nel punto più grosso, in piedi.' },
];

export interface Ultimo { valore: number; data: string }

/** Ultimo e primo valore registrato di ogni misura. */
export function storicoMisure(corpo: Misura[]) {
  const ultimo: Partial<Record<ChiaveMisura, Ultimo>> = {};
  const primo: Partial<Record<ChiaveMisura, Ultimo>> = {};
  const ordinati = [...corpo].sort((a, b) => a.data.localeCompare(b.data));
  for (const m of ordinati) {
    for (const k of ['peso', 'collo', 'spalle', 'petto', 'vita', 'fianchi', 'braccio', 'avambraccio', 'coscia', 'polpaccio', 'bf'] as ChiaveMisura[]) {
      const v = m[k];
      if (v == null) continue;
      if (!primo[k]) primo[k] = { valore: v, data: m.data };
      ultimo[k] = { valore: v, data: m.data };
    }
  }
  return { ultimo, primo };
}

const ATTIVITA: Record<number, number> = { 2: 1.375, 3: 1.45, 4: 1.55, 5: 1.65, 6: 1.725, 7: 1.8 };
const SURPLUS: Record<Obiettivo, number> = { pulito: 1.12, veloce: 1.2, ricomposizione: 1.0 };
/** Aumento di peso consigliato in % del peso a settimana (Iraki et al. 2019 per principianti/intermedi). */
export const RITMO: Record<Obiettivo, [number, number]> = { pulito: [0.25, 0.5], veloce: [0.5, 0.8], ricomposizione: [-0.1, 0.1] };

export interface Giudizio { testo: string; livello: 0 | 1 | 2 | 3 | 4 }

export interface Analisi {
  peso?: number;
  altezza?: number;
  bmi?: number;
  bmiGiudizio?: Giudizio;
  bfNavy?: number;
  bf?: number;
  bfFonte?: 'misura' | 'navy' | 'profilo';
  bfGiudizio?: Giudizio;
  magra?: number;
  grasso?: number;
  ffmi?: number;
  ffmiNorm?: number;
  ffmiGiudizio?: Giudizio;
  adone?: number;
  adoneGiudizio?: Giudizio;
  vitaAltezza?: number;
  potenziale?: {
    magraMax: number;
    pesoMax: number;
    raggiunto: number;
    misure: { chiave: ChiaveMisura; nome: string; attuale?: number; massimo: number }[];
  };
  bmr?: number;
  mantenimento?: number;
  kcal?: number;
  proteine?: number;
  grassi?: number;
  carboidrati?: number;
  ritmo?: { min: number; max: number };
  andamento?: { kgSettimana: number; giorni: number };
  correzione?: { delta: number; testo: string };
  ultimo: Partial<Record<ChiaveMisura, Ultimo>>;
  primo: Partial<Record<ChiaveMisura, Ultimo>>;
}

const tra = (v: number, soglie: number[], testi: string[]): Giudizio => {
  const i = soglie.findIndex((s) => v < s);
  const livello = (i === -1 ? soglie.length : i) as Giudizio['livello'];
  return { testo: testi[livello], livello };
};

/** Pendenza (kg/settimana) delle pesate degli ultimi 28 giorni, con la regressione lineare. */
function andamentoPeso(corpo: Misura[]): { kgSettimana: number; giorni: number } | undefined {
  const ora = Date.now();
  const punti = corpo
    .filter((m) => m.peso != null)
    .map((m) => ({ x: (daISO(m.data).getTime() - ora) / 86400000, y: m.peso! }))
    .filter((p) => p.x >= -28);
  if (punti.length < 4) return undefined;
  const giorni = Math.max(...punti.map((p) => p.x)) - Math.min(...punti.map((p) => p.x));
  if (giorni < 10) return undefined;
  const mx = punti.reduce((n, p) => n + p.x, 0) / punti.length;
  const my = punti.reduce((n, p) => n + p.y, 0) / punti.length;
  const num = punti.reduce((n, p) => n + (p.x - mx) * (p.y - my), 0);
  const den = punti.reduce((n, p) => n + (p.x - mx) ** 2, 0);
  return { kgSettimana: (num / den) * 7, giorni: Math.round(giorni) };
}

export function analizza(profilo: Profilo | undefined, corpo: Misura[]): Analisi {
  const { ultimo, primo } = storicoMisure(corpo);
  const a: Analisi = { ultimo, primo };
  const peso = ultimo.peso?.valore;
  const h = profilo?.altezza;
  const maschio = (profilo?.sesso ?? 'M') === 'M';
  a.peso = peso;
  a.altezza = h;

  if (peso && h) {
    a.bmi = peso / (h / 100) ** 2;
    a.bmiGiudizio = tra(a.bmi, [18.5, 25, 30], ['Sottopeso', 'Normopeso', 'Sovrappeso', 'Obesità']);
  }

  // Grasso corporeo: tua stima nel diario → formula US Navy dalle misure → stima nel profilo.
  const collo = ultimo.collo?.valore, vita = ultimo.vita?.valore, fianchi = ultimo.fianchi?.valore;
  if (h && collo && vita && vita > collo) {
    const bf = maschio
      ? 495 / (1.0324 - 0.19077 * Math.log10(vita - collo) + 0.15456 * Math.log10(h)) - 450
      : fianchi ? 495 / (1.29579 - 0.35004 * Math.log10(vita + fianchi - collo) + 0.221 * Math.log10(h)) - 450 : NaN;
    if (Number.isFinite(bf) && bf > 2 && bf < 60) a.bfNavy = bf;
  }
  if (ultimo.bf) { a.bf = ultimo.bf.valore; a.bfFonte = 'misura'; }
  else if (a.bfNavy) { a.bf = a.bfNavy; a.bfFonte = 'navy'; }
  else if (profilo?.bf) { a.bf = profilo.bf; a.bfFonte = 'profilo'; }
  if (a.bf != null) {
    a.bfGiudizio = maschio
      ? tra(a.bf, [6, 10, 14, 20], ['Grasso essenziale', 'Molto definito', 'Atletico', 'In forma', 'Da definire'])
      : tra(a.bf, [16, 20, 24, 30], ['Molto definita', 'Atletica', 'In forma', 'Nella media', 'Da definire']);
  }

  if (peso && h && a.bf != null) {
    a.magra = peso * (1 - a.bf / 100);
    a.grasso = peso - a.magra;
    a.ffmi = a.magra / (h / 100) ** 2;
    a.ffmiNorm = a.ffmi + 6.1 * (1.8 - h / 100);
    a.ffmiGiudizio = maschio
      ? tra(a.ffmiNorm, [18, 20, 22, 23.5], ['Sotto la media: tanto margine', 'Nella media', 'Allenato', 'Avanzato', 'Eccellente'])
      : tra(a.ffmiNorm, [15, 16.5, 18, 19.5], ['Sotto la media: tanto margine', 'Nella media', 'Allenata', 'Avanzata', 'Eccellente']);
  }

  const spalle = ultimo.spalle?.valore;
  if (spalle && vita) {
    a.adone = spalle / vita;
    a.adoneGiudizio = tra(a.adone, [1.4, 1.5, 1.58, 1.66], ['Da costruire', 'Buono', 'Molto buono', 'Ideale (≈1,618)', 'Eccezionale']);
  }
  if (vita && h) a.vitaAltezza = vita / h;

  // Potenziale naturale stimato (Casey Butt): servono altezza, polso e caviglia.
  if (h && profilo?.polso && profilo.caviglia && maschio) {
    const H = h / 2.54, W = profilo.polso / 2.54, A = profilo.caviglia / 2.54;
    const magraMax = H ** 1.5 * (Math.sqrt(W) / 22.667 + Math.sqrt(A) / 17.0104) * (10 / 224 + 1) * 0.4536;
    const cm = (x: number) => x * 2.54;
    const max: Partial<Record<ChiaveMisura, number>> = {
      petto: cm(1.6817 * W + 1.3759 * A + 0.3314 * H),
      braccio: cm(1.2033 * W + 0.1236 * H),
      avambraccio: cm(0.9626 * W + 0.0989 * H),
      collo: cm(1.1424 * W + 0.1236 * H),
      coscia: cm(1.3868 * A + 0.1695 * H),
      polpaccio: cm(0.9298 * A + 0.121 * H),
    };
    a.potenziale = {
      magraMax,
      pesoMax: magraMax / 0.9,
      raggiunto: a.magra ? a.magra / magraMax : 0,
      misure: (Object.keys(max) as ChiaveMisura[]).map((k) => ({
        chiave: k, nome: MISURE_CORPO.find((m) => m.chiave === k)!.nome, attuale: ultimo[k]?.valore, massimo: max[k]!,
      })),
    };
  }

  // Nutrizione: metabolismo (Mifflin-St Jeor) × attività × surplus per l'obiettivo.
  if (peso && h && profilo?.eta) {
    a.bmr = 10 * peso + 6.25 * h - 5 * profilo.eta + (maschio ? 5 : -161);
    a.mantenimento = a.bmr * (ATTIVITA[profilo.giorni] ?? 1.55);
    const obiettivo = profilo.obiettivo;
    a.kcal = Math.round((a.mantenimento * SURPLUS[obiettivo]) / 50) * 50;
    a.proteine = Math.round(peso * (obiettivo === 'ricomposizione' ? 2.2 : 2.0));
    // Grassi: almeno 0,9 g/kg e almeno il 25% delle calorie (ormoni e vitamine liposolubili).
    a.grassi = Math.round(Math.max(peso * 0.9, (a.kcal * 0.25) / 9));
    a.carboidrati = Math.max(0, Math.round((a.kcal - a.proteine * 4 - a.grassi * 9) / 4));
    const [lo, hi] = RITMO[obiettivo];
    a.ritmo = { min: (peso * lo) / 100, max: (peso * hi) / 100 };
    a.andamento = andamentoPeso(corpo);
    if (a.andamento) {
      const v = a.andamento.kgSettimana;
      if (v < a.ritmo.min - 0.03) a.correzione = { delta: 150, testo: `Stai crescendo più piano del previsto (${v >= 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')} kg/settimana): aggiungi circa 150 kcal al giorno.` };
      else if (v > a.ritmo.max + 0.05) a.correzione = { delta: -150, testo: `Stai crescendo più veloce del previsto (+${v.toFixed(2).replace('.', ',')} kg/settimana): togli circa 150 kcal per restare pulito.` };
      else a.correzione = { delta: 0, testo: `Ritmo perfetto: ${v >= 0 ? '+' : ''}${v.toFixed(2).replace('.', ',')} kg a settimana. Continua così.` };
    }
  }
  return a;
}

/** Proiezione del peso nelle prossime settimane col ritmo consigliato. */
export function proiezione(peso: number, ritmo: { min: number; max: number }, settimane: number) {
  const oggi = Date.now();
  return Array.from({ length: settimane + 1 }, (_, i) => ({
    x: oggi + i * 7 * 86400000,
    min: peso + ritmo.min * i,
    max: peso + ritmo.max * i,
  }));
}
