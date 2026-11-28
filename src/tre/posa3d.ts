// Dal movimento descritto nelle pose (vista di lato o di fronte) allo scheletro 3D.
// Braccia e gambe si calcolano con la cinematica inversa nello spazio: lunghezze sempre esatte,
// gomiti e ginocchia che si piegano dal lato giusto, presa e appoggio dei piedi alla larghezza giusta.
import * as THREE from 'three';
import { ikPolo, interpola, type P } from '../esecuzione/motore';
import type { Esecuzione } from '../esecuzione/Omino';
import type { Scheletro3D } from './corpo3d';

type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Coordinate delle pose (200×200, y in giù, pavimento a 184) → mondo 3D (y in su, pavimento a 0). */
export const da2D = (q: P, z = 0) => V(q[0] - 100, 184 - q[1], z);
const rad = (g: number) => (g * Math.PI) / 180;

export interface Opzioni3D {
  /** Metà della distanza tra le mani (15 = larghezza delle spalle). */
  presa?: number;
  /** Quanto si aprono i gomiti di lato. */
  gomitiFuori?: number;
  /** Metà della distanza tra i piedi. */
  piedi?: number;
  /** Solo vista di fronte: profondità delle mani davanti al corpo, all'inizio e alla fine. */
  profondita?: [number, number];
  /** Solo vista di fronte: inclinazione in avanti del busto (gradi). */
  inclinazione?: number;
  /** Solo vista di fronte: dove puntano i gomiti rispetto alla spalla. */
  poloGomito?: [number, number, number];
  /** Inquadratura: rotazione (gradi, 0 = di lato), elevazione, distanza. */
  camera?: { az?: number; el?: number; distanza?: number };
}

/** Due ossa da `r` verso `t`, piegate nel piano che contiene il polo. */
export function ik3(r: V3, t: V3, a: number, b: number, polo: V3): [V3, V3] {
  const d = t.clone().sub(r);
  const dir = d.clone().normalize();
  const dist = Math.min(Math.max(d.length(), Math.abs(a - b) + 0.01), a + b - 0.01);
  const cosA = (a * a + dist * dist - b * b) / (2 * a * dist);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const pv = polo.clone().sub(r);
  const n = pv.addScaledVector(dir, -pv.dot(dir));
  if (n.lengthSq() < 1e-6) n.set(0, 0, 1).cross(dir);
  n.normalize();
  const gomito = r.clone().addScaledVector(dir, a * cosA).addScaledVector(n, a * sinA);
  const fine = gomito.clone().addScaledVector(t.clone().sub(gomito).normalize(), b);
  return [gomito, fine];
}

function vistaFronte(def: Esecuzione, t: number): Scheletro3D {
  const o = def.tre ?? {};
  const posa = interpola(def.A, def.B, t, !def.lineare);
  const inc = rad(o.inclinazione ?? 0);
  const su = V(Math.sin(inc), Math.cos(inc), 0);
  const fronte = V(su.y, -su.x, 0);
  const pelvi = V(0, 184 - posa.anca[1], 0);
  const spallaC = pelvi.clone().addScaledVector(su, 50);
  const spalle: [V3, V3] = [spallaC.clone().setZ(15), spallaC.clone().setZ(-15)];
  const anche: [V3, V3] = [pelvi.clone().setZ(8.5), pelvi.clone().setZ(-8.5)];
  const prof = o.profondita ? o.profondita[0] + (o.profondita[1] - o.profondita[0]) * t : 6;
  const pg = o.poloGomito ?? [-12, -6, 34];
  const gomiti: V3[] = [], polsi: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const m2 = i === 0 ? posa.mano : posa.mano2 ? posa.mano2 : [2 * posa.anca[0] - posa.mano[0], posa.mano[1]] as P;
    const mano = V(prof, 184 - m2[1], s * Math.abs(m2[0] - posa.anca[0]));
    const polo = spalle[i].clone().add(V(pg[0], pg[1], s * pg[2]));
    const [g, p] = ik3(spalle[i], mano, 28, 26, polo);
    gomiti.push(g); polsi.push(p);
  }
  const ginocchia: V3[] = [], caviglie: V3[] = [], piedi: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const p2 = i === 0 ? posa.piede : posa.piede2 ? posa.piede2 : [2 * posa.anca[0] - posa.piede[0], posa.piede[1]] as P;
    const piede = V(2, 184 - p2[1] + 2.5, s * Math.abs(p2[0] - posa.anca[0]));
    const polo = anche[i].clone().add(V(30, -20, s * 4));
    const [k, c] = ik3(anche[i], piede, 38, 36, polo);
    ginocchia.push(k); caviglie.push(c);
    piedi.push(V(1, 0, s * 0.18).normalize());
  }
  return {
    pelvi, su, fronte, spalle, anche,
    gomiti: gomiti as [V3, V3], polsi: polsi as [V3, V3],
    ginocchia: ginocchia as [V3, V3], caviglie: caviglie as [V3, V3], piedi: piedi as [V3, V3],
    testaSu: su.clone(), testaFronte: fronte.clone(),
  };
}

/** Scheletro 3D dell'esercizio al momento t (0 = posizione di partenza, 1 = contrazione). */
export function scheletro3D(def: Esecuzione, t: number): Scheletro3D {
  if (def.vista === 'fronte') return vistaFronte(def, t);
  const o = def.tre ?? {};
  const posa = interpola(def.A, def.B, t, !def.lineare);
  const b = rad(posa.busto);
  const su = V(Math.cos(b), -Math.sin(b), 0);
  const fronte = V(su.y, -su.x, 0);
  const pelvi = da2D(posa.anca);
  const spallaC2: P = [posa.anca[0] + Math.cos(b) * 50, posa.anca[1] + Math.sin(b) * 50];
  const spallaC = da2D(spallaC2);
  const presa = o.presa ?? 15, fuori = o.gomitiFuori ?? 0, largPiedi = o.piedi ?? 9;
  const spalle: [V3, V3] = [spallaC.clone().setZ(15), spallaC.clone().setZ(-15)];
  const anche: [V3, V3] = [pelvi.clone().setZ(8.5), pelvi.clone().setZ(-8.5)];

  const gomiti: V3[] = [], polsi: V3[] = [];
  const mani: [P, P] = [posa.mano, posa.mano2 ?? posa.mano];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const [g2] = ikPolo(spallaC2, mani[i], 28, 26, (i === 0 ? posa.gomito : posa.gomito2 ?? posa.gomito) ?? 1);
    const polo = da2D(g2, s * (presa + fuori + 3));
    const [g, p] = ik3(spalle[i], da2D(mani[i], s * presa), 28, 26, polo);
    gomiti.push(g); polsi.push(p);
  }

  const ginocchia: V3[] = [], caviglie: V3[] = [], piedi: V3[] = [];
  const pied: [P, P] = [posa.piede, posa.piede2 ?? posa.piede];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const [k2] = ikPolo(posa.anca, pied[i], 38, 36, (i === 0 ? posa.ginocchio : posa.ginocchio2 ?? posa.ginocchio) ?? -1);
    const polo = da2D(k2, s * (largPiedi + 3));
    // la caviglia sta 2,5 sopra l'appoggio (spessore della scarpa)
    const piede = da2D(pied[i], s * largPiedi);
    const [k, c] = ik3(anche[i], piede, 38, 36, polo);
    ginocchia.push(k); caviglie.push(c);
    const pa = rad((i === 0 ? posa.punta : posa.punta2 ?? posa.punta) ?? 0);
    piedi.push(V(Math.cos(pa), -Math.sin(pa), s * 0.16).normalize());
  }

  const bt = rad(posa.busto + (posa.testa ?? 0));
  const testaSu = V(Math.cos(bt), -Math.sin(bt), 0);
  return {
    pelvi, su, fronte, spalle, anche,
    gomiti: gomiti as [V3, V3], polsi: polsi as [V3, V3],
    ginocchia: ginocchia as [V3, V3], caviglie: caviglie as [V3, V3], piedi: piedi as [V3, V3],
    testaSu, testaFronte: V(testaSu.y, -testaSu.x, 0),
  };
}
