export const GRUPPI = ['Petto', 'Schiena', 'Spalle', 'Bicipiti', 'Tricipiti', 'Gambe', 'Glutei', 'Addome', 'Cardio', 'Altro'] as const;
export type Gruppo = (typeof GRUPPI)[number];

export interface Esercizio {
  id: string;
  nome: string;
  gruppo: Gruppo;
  /** A corpo libero: i kg sono facoltativi (zavorra). */
  corpoLibero?: boolean;
}

export interface VoceScheda {
  esercizioId: string;
  serie: number;
  /** Testo libero, es. "8-10" o "12". */
  ripetizioni: string;
  /** Secondi di recupero dopo ogni serie. */
  recupero: number;
}

export interface Scheda {
  id: string;
  nome: string;
  voci: VoceScheda[];
  ordine: number;
}

export interface Serie {
  kg: number | null;
  reps: number | null;
  fatta: boolean;
}

export interface VoceAllenamento {
  id: string;
  esercizioId: string;
  serie: Serie[];
  recupero: number;
  obiettivo?: string;
}

export interface Allenamento {
  id: string;
  nome: string;
  schedaId?: string;
  inizio: number;
  /** Assente finché l'allenamento è in corso. */
  fine?: number;
  voci: VoceAllenamento[];
  nota?: string;
}

/** Una riga del diario del corpo: una per giorno (id = data). */
export interface Misura {
  id: string;
  data: string;
  peso?: number;
  vita?: number;
  petto?: number;
  braccio?: number;
  coscia?: number;
  fianchi?: number;
  kcal?: number;
  proteine?: number;
}

export interface Foto {
  id: string;
  data: string;
  /** JPEG già ridotto, come data URL. */
  immagine: string;
}

export interface Impostazioni {
  id: 'impostazioni';
  recupero: number;
  suono: boolean;
  schermoAcceso: boolean;
  obiettivoKcal?: number;
  obiettivoProteine?: number;
  ultimoBackup?: number;
}

export interface Backup {
  app: 'palestra';
  versione: 1;
  creato: number;
  esercizi: Esercizio[];
  schede: Scheda[];
  allenamenti: Allenamento[];
  corpo: Misura[];
  foto: Foto[];
  impostazioni: Impostazioni[];
}
