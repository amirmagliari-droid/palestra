import type { Esercizio, Gruppo, Scheda } from './tipi';

// Esercizi di partenza. Gli id sono fissi così le schede d'esempio li trovano.
const ELENCO: [string, string, Gruppo, boolean?][] = [
  ['panca-inclinata-mp', 'Panca inclinata al multipower', 'Petto'],
  ['panca-piana', 'Panca piana bilanciere', 'Petto'],
  ['panca-inclinata-manubri', 'Panca inclinata manubri', 'Petto'],
  ['panca-manubri', 'Panca piana manubri', 'Petto'],
  ['croci-cavi', 'Croci ai cavi (dall\'alto)', 'Petto'],
  ['chest-press', 'Chest press', 'Petto'],
  ['dip', 'Dip alle parallele', 'Petto', true],
  ['piegamenti', 'Piegamenti', 'Petto', true],
  ['trazioni', 'Trazioni alla sbarra', 'Schiena', true],
  ['lat-machine', 'Lat machine', 'Schiena'],
  ['rematore-petto-appoggio', 'Rematore con petto in appoggio', 'Schiena'],
  ['rematore-bilanciere', 'Rematore bilanciere', 'Schiena'],
  ['rematore-manubrio', 'Rematore manubrio', 'Schiena'],
  ['pulley', 'Pulley basso', 'Schiena'],
  ['stacco', 'Stacco da terra', 'Schiena'],
  ['military-mp', 'Military press seduto al multipower', 'Spalle'],
  ['lento-avanti', 'Lento avanti', 'Spalle'],
  ['shoulder-press-manubri', 'Shoulder press manubri', 'Spalle'],
  ['alzate-laterali', 'Alzate laterali', 'Spalle'],
  ['face-pull', 'Face pull', 'Spalle'],
  ['alzate-posteriori', 'Alzate posteriori', 'Spalle'],
  ['curl-bilanciere', 'Curl bilanciere', 'Bicipiti'],
  ['curl-manubri', 'Curl manubri', 'Bicipiti'],
  ['curl-martello', 'Curl a martello', 'Bicipiti'],
  ['curl-cavi', 'Curl ai cavi', 'Bicipiti'],
  ['pushdown-corda', 'Push down con corda', 'Tricipiti'],
  ['pushdown', 'Push down con barra', 'Tricipiti'],
  ['french-press', 'French press', 'Tricipiti'],
  ['estensioni-testa', 'Estensioni sopra la testa al cavo', 'Tricipiti'],
  ['hack-squat', 'Hack squat', 'Gambe'],
  ['squat', 'Squat bilanciere', 'Gambe'],
  ['pressa', 'Pressa', 'Gambe'],
  ['affondi', 'Affondi', 'Gambe'],
  ['bulgarian', 'Bulgarian split squat', 'Gambe'],
  ['leg-extension', 'Leg extension', 'Gambe'],
  ['leg-curl-seduto', 'Leg curl seduto', 'Gambe'],
  ['leg-curl', 'Leg curl sdraiato', 'Gambe'],
  ['stacco-rumeno', 'Stacco rumeno', 'Gambe'],
  ['calf', 'Calf raise in piedi', 'Gambe'],
  ['calf-seduto', 'Calf seduto', 'Gambe'],
  ['hip-thrust', 'Hip thrust', 'Glutei'],
  ['abductor', 'Abductor machine', 'Glutei'],
  ['crunch', 'Crunch', 'Addome', true],
  ['crunch-cavi', 'Crunch ai cavi', 'Addome'],
  ['plank', 'Plank (secondi)', 'Addome', true],
  ['leg-raise', 'Leg raise alla sbarra', 'Addome', true],
  ['tapis-roulant', 'Tapis roulant (minuti)', 'Cardio', true],
  ['cyclette', 'Cyclette (minuti)', 'Cardio', true],
];

export const ESERCIZI_BASE: Esercizio[] = ELENCO.map(([id, nome, gruppo, corpoLibero]) => ({
  id, nome, gruppo, ...(corpoLibero ? { corpoLibero } : {}),
}));

/** Carichi di lavoro di partenza (kg). Croci: per lato. Manubri: per manubrio. */
export const CARICHI_INIZIALI: Record<string, number> = {
  'panca-inclinata-mp': 30,
  'croci-cavi': 6.5,
  'curl-manubri': 12.5,
  'curl-martello': 12.5,
  'alzate-laterali': 8,
  'lat-machine': 50,
  'pushdown-corda': 10,
  pushdown: 10,
};

type VoceBreve = [string, number, string, number, number?, string?];
const scheda = (id: string, nome: string, ordine: number, voci: VoceBreve[]): Scheda => ({
  id, nome, ordine,
  voci: voci.map(([esercizioId, serie, ripetizioni, recupero, riscaldamento, nota]) => ({
    esercizioId, serie, ripetizioni, recupero,
    ...(riscaldamento ? { riscaldamento } : {}),
    ...(nota ? { nota } : {}),
    ...(CARICHI_INIZIALI[esercizioId] != null ? { kg: CARICHI_INIZIALI[esercizioId] } : {}),
  })),
});

/**
 * Programma Upper/Lower su 4 giorni, costruito sul tuo modo di allenarti:
 * 2 serie allenanti pesanti a cedimento (o a 1 ripetizione dal cedimento), 6-8 ripetizioni,
 * 1:30-2:00 di recupero, 1-2 serie di riscaldamento sul primo esercizio di ogni muscolo.
 */
export const PROGRAMMA_UPPER_LOWER: Scheda[] = [
  scheda('ul-upper-a', 'Upper A · petto e schiena', 0, [
    ['panca-inclinata-mp', 2, '6-8', 120, 2, 'Panca a 30°'],
    ['croci-cavi', 2, '8-10', 90, 0, 'Cavi dall\'alto verso il basso · kg per lato'],
    ['lat-machine', 2, '6-8', 120, 2, 'Presa larga'],
    ['rematore-petto-appoggio', 2, '6-8', 120, 0, 'Gomiti verso i fianchi'],
    ['military-mp', 2, '6-8', 120, 1],
    ['alzate-laterali', 2, '8-12', 90],
    ['curl-manubri', 2, '6-8', 90, 1],
    ['pushdown-corda', 2, '8-10', 90, 1, 'Corda o barra: come ti senti'],
  ]),
  scheda('ul-lower-a', 'Lower A · quadricipiti', 1, [
    ['hack-squat', 2, '6-8', 150, 2],
    ['stacco-rumeno', 2, '6-8', 150, 1],
    ['leg-extension', 2, '8-10', 90],
    ['leg-curl-seduto', 2, '8-10', 90],
    ['calf', 2, '8-12', 90, 1],
    ['crunch-cavi', 2, '8-12', 90],
  ]),
  scheda('ul-upper-b', 'Upper B · spalle e braccia', 2, [
    ['military-mp', 2, '6-8', 120, 2],
    ['panca-inclinata-mp', 2, '6-8', 120, 1],
    ['lat-machine', 2, '6-8', 120, 2, 'Presa stretta o neutra'],
    ['rematore-petto-appoggio', 2, '6-8', 120],
    ['alzate-laterali', 2, '8-12', 90],
    ['croci-cavi', 2, '8-10', 90, 0, 'kg per lato'],
    ['curl-martello', 2, '6-8', 90, 1],
    ['estensioni-testa', 2, '8-10', 90, 1, 'Al posto di un push down: braccio sopra la testa'],
  ]),
  scheda('ul-lower-b', 'Lower B · femorali e glutei', 3, [
    ['stacco-rumeno', 2, '6-8', 150, 2],
    ['pressa', 2, '8-10', 150, 1],
    ['leg-curl-seduto', 2, '8-10', 90],
    ['bulgarian', 2, '8-10', 120, 0, 'Ripetizioni per gamba'],
    ['calf-seduto', 2, '10-15', 90],
    ['leg-raise', 2, '8-12', 90],
  ]),
];

export const SCHEDE_ESEMPIO: Scheda[] = [
  scheda('esempio-push', 'Push · petto, spalle, tricipiti', 0, [
    ['panca-piana', 4, '6-8', 150],
    ['panca-inclinata-manubri', 3, '8-10', 120],
    ['lento-avanti', 3, '8-10', 120],
    ['alzate-laterali', 3, '12-15', 60],
    ['pushdown', 3, '10-12', 60],
  ]),
  scheda('esempio-pull', 'Pull · schiena, bicipiti', 1, [
    ['trazioni', 4, '6-8', 150],
    ['rematore-bilanciere', 3, '8-10', 120],
    ['lat-machine', 3, '10-12', 90],
    ['face-pull', 3, '12-15', 60],
    ['curl-manubri', 3, '10-12', 60],
  ]),
  scheda('esempio-legs', 'Legs · gambe e addome', 2, [
    ['squat', 4, '6-8', 180],
    ['stacco-rumeno', 3, '8-10', 120],
    ['pressa', 3, '10-12', 120],
    ['leg-curl', 3, '10-12', 90],
    ['calf', 4, '12-15', 60],
    ['crunch-cavi', 3, '12-15', 60],
  ]),
];
