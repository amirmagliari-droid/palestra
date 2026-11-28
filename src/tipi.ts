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
  /** Serie di riscaldamento consigliate prima delle allenanti (0-2). */
  riscaldamento?: number;
  /** Indicazione breve (es. "cavi dall'alto verso il basso"). */
  nota?: string;
  /** Carico di lavoro attuale (kg); serve finché non ci sono allenamenti salvati. */
  kg?: number;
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
  riscaldamento?: number;
  nota?: string;
  kg?: number;
  /** Serie di riscaldamento già fatte. */
  riscFatte?: boolean[];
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
  collo?: number;
  spalle?: number;
  petto?: number;
  vita?: number;
  fianchi?: number;
  braccio?: number;
  avambraccio?: number;
  coscia?: number;
  polpaccio?: number;
  /** Grasso corporeo stimato da te (%), se lo conosci. */
  bf?: number;
  kcal?: number;
  proteine?: number;
}

export interface Foto {
  id: string;
  data: string;
  /** JPEG già ridotto, come data URL. */
  immagine: string;
}

export type Obiettivo = 'pulito' | 'veloce' | 'ricomposizione';

export interface Profilo {
  sesso: 'M' | 'F';
  eta?: number;
  altezza?: number;
  /** Circonferenze delle ossa: servono per stimare il potenziale muscolare. */
  polso?: number;
  caviglia?: number;
  /** Grasso corporeo stimato a occhio (%), usato se mancano le misure. */
  bf?: number;
  obiettivo: Obiettivo;
  /** Allenamenti a settimana. */
  giorni: number;
}

export type TipoTraguardo = 'peso' | 'misura' | 'massimale' | 'adone' | 'ffmi' | 'costanza' | 'proteine';

export interface Traguardo {
  id: string;
  tipo: TipoTraguardo;
  /** Misura (es. "braccio") o id esercizio. */
  chiave?: string;
  titolo: string;
  unita: string;
  partenza: number;
  meta: number;
  creato: number;
  raggiunto?: number;
  /** Generato dall'app: quando lo raggiungi ne propone uno nuovo più in là. */
  auto?: boolean;
}

export interface Impostazioni {
  id: 'impostazioni';
  recupero: number;
  suono: boolean;
  schermoAcceso: boolean;
  obiettivoKcal?: number;
  obiettivoProteine?: number;
  ultimoBackup?: number;
  profilo?: Profilo;
  /** Calorie e proteine calcolate dal profilo invece che scritte a mano. */
  nutrizioneAuto?: boolean;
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
  traguardi?: Traguardo[];
}
