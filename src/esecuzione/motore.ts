// Motore dell'omino: scheletro 2D con cinematica inversa per braccia e gambe.
// Le pose dicono dove stanno anca, inclinazione del busto, mani e piedi; gomiti e ginocchia
// si calcolano da soli, così le ossa non cambiano mai lunghezza durante l'animazione.

export type P = [number, number];
export type Polo = number | P;

export interface Posa {
  anca: P;
  /** Direzione anca → spalle in gradi (0 = destra, 90 = giù, -90 = su). */
  busto: number;
  /** Inclinazione della testa rispetto al busto. */
  testa?: number;
  mano: P;
  mano2?: P;
  /** Dove "punta" il gomito: un verso (+1/-1) o un punto relativo alla spalla. */
  gomito?: Polo;
  gomito2?: Polo;
  piede: P;
  piede2?: P;
  /** Dove punta il ginocchio: verso o punto relativo all'anca. */
  ginocchio?: Polo;
  ginocchio2?: Polo;
  /** Angolo del piede (0 = punta in avanti). */
  punta?: number;
  punta2?: number;
  /** Scorcio: quanto appare lungo il braccio (1 = di profilo, 0,6 = il gomito va verso di noi). */
  kBraccio?: number;
  kAvambraccio?: number;
}

export const LUNGHEZZE = { busto: 50, collo: 6, testa: 8.5, omero: 28, avambraccio: 26, femore: 38, tibia: 36, piede: 11 };

export interface Scheletro {
  anca: P; spalla: P; baseCollo: P; testa: P;
  gomito: P; polso: P; gomito2: P; polso2: P;
  ginocchio: P; caviglia: P; punta: P;
  ginocchio2: P; caviglia2: P; punta2: P;
  spalla2: P; anca2: P;
  dirBusto: P;
}

const rad = (g: number) => (g * Math.PI) / 180;
const vers = (g: number): P => [Math.cos(rad(g)), Math.sin(rad(g))];
export const somma = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
function lerpAngolo(a: number, b: number, t: number) {
  let d = ((b - a + 540) % 360) - 180;
  if (d === -180) d = 180;
  return a + d * t;
}

/** Come ik, ma sceglie la piegatura più vicina al polo (punto relativo alla radice). */
export function ikPolo(r: P, t: P, a: number, b: number, polo: Polo): [P, P] {
  if (typeof polo === 'number') return ik(r, t, a, b, polo);
  const p: P = [r[0] + polo[0], r[1] + polo[1]];
  const s1 = ik(r, t, a, b, 1);
  const s2 = ik(r, t, a, b, -1);
  const dist = (q: P) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  return dist(s1[0]) <= dist(s2[0]) ? s1 : s2;
}

/** Due ossa da r verso il bersaglio t: ritorna l'articolazione centrale e l'estremità. */
export function ik(r: P, t: P, a: number, b: number, verso: number): [P, P] {
  const dx = t[0] - r[0], dy = t[1] - r[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 0.01), a + b - 0.01);
  const base = Math.atan2(dy, dx);
  const alfa = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const ang = base + verso * alfa;
  const m: P = [r[0] + a * Math.cos(ang), r[1] + a * Math.sin(ang)];
  const ang2 = Math.atan2(t[1] - m[1], t[0] - m[0]);
  return [m, [m[0] + b * Math.cos(ang2), m[1] + b * Math.sin(ang2)]];
}

const lerpPolo = (x: Polo | undefined, y: Polo | undefined, t: number): Polo | undefined =>
  Array.isArray(x) && Array.isArray(y) ? lerpP(x, y, t) : x ?? y;

/** Spalla della posa (serve per muovere le mani ad arco attorno alla spalla). */
const spallaDi = (p: Posa): P => somma(p.anca, vers(p.busto), LUNGHEZZE.busto);

/** Mano ad arco: interpola distanza e angolo rispetto alla spalla, come fa un braccio vero. */
function manoArco(a: Posa, b: Posa, ma: P, mb: P, t: number): P {
  const sa = spallaDi(a), sb = spallaDi(b), st = lerpP(sa, sb, t);
  const ra: P = [ma[0] - sa[0], ma[1] - sa[1]], rb: P = [mb[0] - sb[0], mb[1] - sb[1]];
  const da = Math.hypot(ra[0], ra[1]), db = Math.hypot(rb[0], rb[1]);
  const aa = (Math.atan2(ra[1], ra[0]) * 180) / Math.PI, ab = (Math.atan2(rb[1], rb[0]) * 180) / Math.PI;
  const ang = lerpAngolo(aa, ab, t), d = lerp(da, db, t);
  return somma(st, vers(ang), d);
}

export function interpola(a: Posa, b: Posa, t: number, arco = true): Posa {
  const opz = (x: P | undefined, y: P | undefined) => (x && y ? lerpP(x, y, t) : x ?? y);
  const mano = arco ? manoArco(a, b, a.mano, b.mano, t) : lerpP(a.mano, b.mano, t);
  const mano2 = a.mano2 && b.mano2 ? (arco ? manoArco(a, b, a.mano2, b.mano2, t) : lerpP(a.mano2, b.mano2, t)) : a.mano2 ?? b.mano2;
  return {
    anca: lerpP(a.anca, b.anca, t),
    busto: lerpAngolo(a.busto, b.busto, t),
    testa: lerp(a.testa ?? 0, b.testa ?? 0, t),
    mano,
    mano2,
    gomito: lerpPolo(a.gomito, b.gomito, t), gomito2: lerpPolo(a.gomito2, b.gomito2, t),
    piede: lerpP(a.piede, b.piede, t),
    piede2: opz(a.piede2, b.piede2),
    ginocchio: lerpPolo(a.ginocchio, b.ginocchio, t), ginocchio2: lerpPolo(a.ginocchio2, b.ginocchio2, t),
    punta: lerpAngolo(a.punta ?? 0, b.punta ?? 0, t),
    kBraccio: lerp(a.kBraccio ?? 1, b.kBraccio ?? 1, t),
    kAvambraccio: lerp(a.kAvambraccio ?? 1, b.kAvambraccio ?? 1, t),
    punta2: a.punta2 != null || b.punta2 != null ? lerpAngolo(a.punta2 ?? a.punta ?? 0, b.punta2 ?? b.punta ?? 0, t) : undefined,
  };
}

/** Lato: di profilo il braccio e la gamba "lontani" sono spostati un poco indietro. */
const LONTANO: P = [-3, -2];

export function scheletroProfilo(p: Posa): Scheletro {
  const L = LUNGHEZZE;
  const d = vers(p.busto);
  const spalla = somma(p.anca, d, L.busto);
  const baseCollo = somma(spalla, d, L.collo);
  const testa = somma(baseCollo, vers(p.busto + (p.testa ?? 0)), L.testa);
  const lo = L.omero * (p.kBraccio ?? 1), la = L.avambraccio * (p.kAvambraccio ?? 1);
  const [gomito, polso] = ikPolo(spalla, p.mano, lo, la, p.gomito ?? 1);
  const spalla2 = somma(spalla, LONTANO);
  const [gomito2, polso2] = ikPolo(spalla2, p.mano2 ?? somma(p.mano, LONTANO), lo, la, p.gomito2 ?? p.gomito ?? 1);
  const [ginocchio, caviglia] = ikPolo(p.anca, p.piede, L.femore, L.tibia, p.ginocchio ?? -1);
  const anca2 = somma(p.anca, LONTANO);
  const [ginocchio2, caviglia2] = ikPolo(anca2, p.piede2 ?? somma(p.piede, LONTANO), L.femore, L.tibia, p.ginocchio2 ?? p.ginocchio ?? -1);
  return {
    anca: p.anca, spalla, baseCollo, testa, gomito, polso, gomito2, polso2,
    ginocchio, caviglia, punta: somma(caviglia, vers(p.punta ?? 0), L.piede),
    ginocchio2, caviglia2, punta2: somma(caviglia2, vers(p.punta2 ?? p.punta ?? 0), L.piede),
    spalla2, anca2, dirBusto: d,
  };
}

/** Vista di fronte: braccia e gambe a specchio rispetto al centro. */
export function scheletroFronte(p: Posa): Scheletro {
  const L = LUNGHEZZE;
  const d = vers(p.busto);
  const centroSpalle = somma(p.anca, d, L.busto - 2);
  const baseCollo = somma(centroSpalle, d, L.collo + 2);
  const testa = somma(baseCollo, d, L.testa);
  const spalla: P = [centroSpalle[0] + 14, centroSpalle[1]];
  const spalla2: P = [centroSpalle[0] - 14, centroSpalle[1]];
  const specchio = (q: P): P => [2 * p.anca[0] - q[0], q[1]];
  const g = typeof p.gomito === 'number' || p.gomito == null ? (p.gomito as number | undefined) ?? 1 : 1;
  const [gomito, polso] = ik(spalla, p.mano, L.omero, L.avambraccio, g);
  const [gomito2, polso2] = ik(spalla2, p.mano2 ?? specchio(p.mano), L.omero, L.avambraccio, -g);
  const anca: P = [p.anca[0] + 7.6, p.anca[1]];
  const anca2: P = [p.anca[0] - 7.6, p.anca[1]];
  // Di fronte le ginocchia si piegano verso l'esterno, mai a X.
  const k = typeof p.ginocchio === 'number' ? p.ginocchio : -1;
  const [ginocchio, caviglia] = ik(anca, p.piede, L.femore, L.tibia, k);
  const [ginocchio2, caviglia2] = ik(anca2, p.piede2 ?? specchio(p.piede), L.femore, L.tibia, -k);
  return {
    anca, spalla, baseCollo, testa, gomito, polso, gomito2, polso2,
    ginocchio, caviglia, punta: somma(caviglia, [1, 0], 7),
    ginocchio2, caviglia2, punta2: somma(caviglia2, [-1, 0], 7),
    spalla2, anca2, dirBusto: d,
  };
}

/** Facilità: lenta all'inizio e alla fine, come un movimento vero. */
export const morbido = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
