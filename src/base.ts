import type { Esercizio, Gruppo, Scheda } from './tipi';

// Esercizi di partenza. Gli id sono fissi così le schede d'esempio li trovano.
const ELENCO: [string, string, Gruppo, boolean?][] = [
  ['panca-piana', 'Panca piana bilanciere', 'Petto'],
  ['panca-inclinata-manubri', 'Panca inclinata manubri', 'Petto'],
  ['panca-manubri', 'Panca piana manubri', 'Petto'],
  ['croci-cavi', 'Croci ai cavi', 'Petto'],
  ['chest-press', 'Chest press', 'Petto'],
  ['dip', 'Dip alle parallele', 'Petto', true],
  ['piegamenti', 'Piegamenti', 'Petto', true],
  ['trazioni', 'Trazioni alla sbarra', 'Schiena', true],
  ['lat-machine', 'Lat machine', 'Schiena'],
  ['rematore-bilanciere', 'Rematore bilanciere', 'Schiena'],
  ['rematore-manubrio', 'Rematore manubrio', 'Schiena'],
  ['pulley', 'Pulley basso', 'Schiena'],
  ['stacco', 'Stacco da terra', 'Schiena'],
  ['lento-avanti', 'Lento avanti', 'Spalle'],
  ['shoulder-press-manubri', 'Shoulder press manubri', 'Spalle'],
  ['alzate-laterali', 'Alzate laterali', 'Spalle'],
  ['face-pull', 'Face pull', 'Spalle'],
  ['alzate-posteriori', 'Alzate posteriori', 'Spalle'],
  ['curl-bilanciere', 'Curl bilanciere', 'Bicipiti'],
  ['curl-manubri', 'Curl manubri', 'Bicipiti'],
  ['curl-martello', 'Curl a martello', 'Bicipiti'],
  ['curl-cavi', 'Curl ai cavi', 'Bicipiti'],
  ['pushdown', 'Push down ai cavi', 'Tricipiti'],
  ['french-press', 'French press', 'Tricipiti'],
  ['estensioni-testa', 'Estensioni sopra la testa', 'Tricipiti'],
  ['squat', 'Squat bilanciere', 'Gambe'],
  ['pressa', 'Pressa', 'Gambe'],
  ['affondi', 'Affondi', 'Gambe'],
  ['bulgarian', 'Bulgarian split squat', 'Gambe'],
  ['leg-extension', 'Leg extension', 'Gambe'],
  ['leg-curl', 'Leg curl', 'Gambe'],
  ['stacco-rumeno', 'Stacco rumeno', 'Gambe'],
  ['calf', 'Calf raise in piedi', 'Gambe'],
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

type VoceBreve = [string, number, string, number];
const scheda = (id: string, nome: string, ordine: number, voci: VoceBreve[]): Scheda => ({
  id, nome, ordine,
  voci: voci.map(([esercizioId, serie, ripetizioni, recupero]) => ({ esercizioId, serie, ripetizioni, recupero })),
});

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
