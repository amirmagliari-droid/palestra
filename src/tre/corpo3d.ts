// Corpo 3D: ogni parte è un volume costruito per sezioni (come una scultura al tornio, ma con sezioni
// diverse davanti, dietro e di lato), poi posizionato sullo scheletro a ogni fotogramma.
// I muscoli allenati si colorano direttamente sulla superficie (rosso) con uno shader.
import * as THREE from 'three';
import type { Muscolo } from '../esecuzione/Omino';

type V3 = THREE.Vector3;
/** Sezione: t lungo l'osso (0..1), raggio davanti, dietro, di lato. */
type Anello = [number, number, number, number];
/** Zona di un muscolo sulla parte: tratto lungo l'osso e settore angolare (0 = davanti, π/2 = esterno, π = dietro). */
interface Zona { t0: number; t1: number; ang: number; ampiezza: number }

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function interpolaAnelli(anelli: Anello[], t: number): [number, number, number] {
  const n = anelli.length;
  let i = 0;
  while (i < n - 2 && anelli[i + 1][0] < t) i++;
  const a = anelli[Math.max(0, i - 1)], b = anelli[i], c = anelli[i + 1], d = anelli[Math.min(n - 1, i + 2)];
  const u = Math.min(1, Math.max(0, (t - b[0]) / (c[0] - b[0] || 1)));
  const cr = (k: number) => {
    const p0 = a[k], p1 = b[k], p2 = c[k], p3 = d[k];
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  };
  return [Math.max(0.05, cr(1)), Math.max(0.05, cr(2)), Math.max(0.05, cr(3))];
}

/** Volume lungo l'asse Y (0..lunghezza) con sezioni superellittiche e tappi alle estremità. */
function volume(anelli: Anello[], lunghezza: number, radiali = 30, passi = 40, esponente = 2.3,
  pesi?: (t: number, ang: number) => [number, number]): THREE.BufferGeometry {
  const t0 = anelli[0][0], t1 = anelli[anelli.length - 1][0];
  const pos: number[] = [], prim: number[] = [], sec: number[] = [], idx: number[] = [];
  const e = 2 / esponente;
  for (let i = 0; i <= passi; i++) {
    const t = t0 + ((t1 - t0) * i) / passi;
    const [f, b, s] = interpolaAnelli(anelli, t);
    for (let j = 0; j < radiali; j++) {
      const ang = (j / radiali) * Math.PI * 2;
      const c = Math.cos(ang), sn = Math.sin(ang);
      const x = Math.sign(c) * Math.pow(Math.abs(c), e) * (c >= 0 ? f : b);
      const z = Math.sign(sn) * Math.pow(Math.abs(sn), e) * s;
      pos.push(x, t * lunghezza, z);
      const [p, q] = pesi ? pesi(t, ang) : [0, 0];
      prim.push(p); sec.push(q);
    }
  }
  for (let i = 0; i < passi; i++) {
    for (let j = 0; j < radiali; j++) {
      const a = i * radiali + j, b = i * radiali + ((j + 1) % radiali);
      const c = a + radiali, d = b + radiali;
      idx.push(a, c, b, b, c, d);
    }
  }
  // tappi: un vertice al centro di ciascuna estremità
  const base = pos.length / 3;
  pos.push(0, t0 * lunghezza - 0.01, 0, 0, t1 * lunghezza + 0.01, 0);
  const pb = pesi ? pesi(t0, 0) : [0, 0], pt = pesi ? pesi(t1, 0) : [0, 0];
  prim.push(pb[0], pt[0]); sec.push(pb[1], pt[1]);
  const ultimo = passi * radiali;
  for (let j = 0; j < radiali; j++) {
    idx.push(base, j, (j + 1) % radiali);
    idx.push(base + 1, ultimo + ((j + 1) % radiali), ultimo + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPrim', new THREE.Float32BufferAttribute(prim, 1));
  g.setAttribute('aSec', new THREE.Float32BufferAttribute(sec, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Copia speculare (lato destro): z → -z e triangoli girati. */
function specchio(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = g.clone();
  const p = m.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, -p.getZ(i));
  const ind = m.getIndex()!;
  const arr = ind.array as Uint16Array | Uint32Array;
  for (let i = 0; i < arr.length; i += 3) { const t = arr[i + 1]; arr[i + 1] = arr[i + 2]; arr[i + 2] = t; }
  ind.needsUpdate = true;
  m.computeVertexNormals();
  return m;
}

// ── Forme (unità ≈ 1,2 cm; busto 50 dall'anca alla linea delle spalle) ──
const A_BUSTO: Anello[] = [
  [-0.16, 2, 3, 3], [-0.13, 5.6, 8.4, 10.6], [-0.02, 7.6, 11, 13.6], [0.12, 8, 10.4, 13.8], [0.3, 7.4, 8.3, 12.2],
  [0.48, 8.8, 9.2, 13.6], [0.66, 11.4, 10.4, 15.8], [0.82, 10.8, 10.6, 16.8], [0.93, 8.2, 8.8, 15], [1.02, 5.6, 6.4, 9.6], [1.1, 4.6, 5, 5.4], [1.12, 1.5, 1.5, 1.5],
];
const A_COLLO: Anello[] = [[-0.1, 5.2, 5.6, 5.6], [0.5, 4.5, 5, 5], [1.05, 4.3, 4.6, 4.6]];
const A_TESTA: Anello[] = [
  [-0.04, 1.6, 2.2, 2.2], [0.08, 6.4, 4.4, 5.8], [0.28, 8.2, 7.4, 7.3], [0.5, 9.2, 9.4, 8.2], [0.72, 8.8, 9.6, 8.5], [0.9, 6.4, 7.4, 7], [1.0, 1.6, 2, 2],
];
const A_OMERO: Anello[] = [
  [-0.18, 2, 2, 2], [-0.12, 5.8, 6.4, 6.8], [0.06, 7.2, 7, 8], [0.3, 5.9, 6.3, 5.7], [0.56, 6.4, 6.3, 5.3], [0.82, 4.9, 5.1, 4.7], [1.0, 4.1, 4.3, 4.3], [1.1, 1.5, 1.5, 1.5],
];
const A_AVAMBRACCIO: Anello[] = [
  [-0.1, 1.5, 1.5, 1.5], [-0.04, 4.2, 4.2, 4.2], [0.18, 5, 4.7, 5.2], [0.5, 4.1, 3.8, 4.3], [0.9, 2.6, 2.4, 3.5], [1.02, 2.4, 2.2, 3.3], [1.06, 1, 1, 1],
];
const A_MANO: Anello[] = [[-0.12, 1, 1, 1], [0, 2.3, 2.1, 3.2], [0.4, 3.1, 2.7, 4.2], [0.82, 2.8, 2.5, 3.9], [1.02, 1.4, 1.2, 2.2]];
const A_FEMORE: Anello[] = [
  [-0.14, 2, 2, 2], [-0.08, 7.6, 8.4, 8.2], [0.1, 8.4, 8.8, 8.8], [0.36, 8.6, 7.8, 8], [0.66, 7.2, 6.6, 6.6], [0.88, 5.7, 5.5, 5.5], [1.0, 5.1, 5, 5.1], [1.08, 1.6, 1.6, 1.6],
];
const A_TIBIA: Anello[] = [
  [-0.08, 1.6, 1.6, 1.6], [-0.03, 4.9, 4.9, 4.9], [0.2, 4.5, 6.4, 5.5], [0.44, 3.9, 5.3, 4.7], [0.78, 3.1, 3.4, 3.3], [1.0, 2.9, 2.9, 2.9], [1.05, 1.2, 1.2, 1.2],
];
// Scarpa: l'asse è la direzione del piede; "davanti" è il collo del piede (verso l'alto).
const A_SCARPA: Anello[] = [[-0.04, 1, 1, 1], [0.02, 2.8, 1.8, 3.2], [0.3, 4.4, 2, 3.7], [0.72, 2.6, 2, 4.3], [0.95, 1.7, 1.9, 3.6], [1.0, 0.8, 0.8, 1.6]];
const A_SUOLA: Anello[] = [[-0.03, 1, 1, 1], [0.02, 0.9, 1.4, 3.5], [0.5, 0.9, 1.4, 4.1], [0.95, 0.9, 1.4, 3.7], [1.01, 0.5, 0.6, 1.4]];

const ZONE: Partial<Record<Muscolo, { parte: Parte; zone: Zona[] }>> & Record<string, { parte: Parte; zone: Zona[] }> = {
  // due pettorali, separati dallo sterno
  petto: { parte: 'busto', zone: [{ t0: 0.6, t1: 0.97, ang: 0.62, ampiezza: 0.56 }, { t0: 0.6, t1: 0.97, ang: -0.62, ampiezza: 0.56 }] },
  pettoAlto: { parte: 'busto', zone: [{ t0: 0.78, t1: 0.98, ang: 0.6, ampiezza: 0.55 }, { t0: 0.78, t1: 0.98, ang: -0.6, ampiezza: 0.55 }] },
  pettoBasso: { parte: 'busto', zone: [{ t0: 0.6, t1: 0.82, ang: 0.6, ampiezza: 0.56 }, { t0: 0.6, t1: 0.82, ang: -0.6, ampiezza: 0.56 }] },
  addome: { parte: 'busto', zone: [{ t0: 0.12, t1: 0.57, ang: 0, ampiezza: 0.6 }] },
  dorsali: { parte: 'busto', zone: [{ t0: 0.42, t1: 0.88, ang: 2.25, ampiezza: 0.75 }, { t0: 0.42, t1: 0.88, ang: -2.25, ampiezza: 0.75 }] },
  trapezio: { parte: 'busto', zone: [{ t0: 0.8, t1: 1.08, ang: Math.PI, ampiezza: 1.05 }] },
  lombari: { parte: 'busto', zone: [{ t0: 0.08, t1: 0.42, ang: Math.PI, ampiezza: 0.6 }] },
  glutei: { parte: 'busto', zone: [{ t0: -0.14, t1: 0.16, ang: Math.PI, ampiezza: 1.25 }] },
  spalle: { parte: 'omero', zone: [{ t0: -0.14, t1: 0.32, ang: 0.45, ampiezza: 0.85 }] },
  spalleLaterali: { parte: 'omero', zone: [{ t0: -0.14, t1: 0.34, ang: Math.PI / 2, ampiezza: 0.95 }] },
  spallePost: { parte: 'omero', zone: [{ t0: -0.14, t1: 0.32, ang: 2.65, ampiezza: 0.85 }] },
  bicipiti: { parte: 'omero', zone: [{ t0: 0.28, t1: 0.9, ang: 0, ampiezza: 0.95 }] },
  tricipiti: { parte: 'omero', zone: [{ t0: 0.2, t1: 0.88, ang: Math.PI, ampiezza: 1.05 }] },
  avambracci: { parte: 'avambraccio', zone: [{ t0: 0, t1: 0.66, ang: 0.5, ampiezza: 1.4 }] },
  quadricipiti: { parte: 'femore', zone: [{ t0: 0.08, t1: 0.92, ang: 0, ampiezza: 1.25 }] },
  femorali: { parte: 'femore', zone: [{ t0: 0.12, t1: 0.88, ang: Math.PI, ampiezza: 1.05 }] },
  polpacci: { parte: 'tibia', zone: [{ t0: 0.04, t1: 0.56, ang: Math.PI, ampiezza: 1.15 }] },
};
type Parte = 'busto' | 'omero' | 'avambraccio' | 'femore' | 'tibia';

function pesoZona(z: Zona, t: number, ang: number): number {
  const e = 0.07;
  const lungo = smooth(z.t0 - e, z.t0 + e, t) * (1 - smooth(z.t1 - e, z.t1 + e, t));
  let d = Math.abs(((ang - z.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  d = Math.min(d, Math.PI * 2 - d);
  const giro = 1 - smooth(z.ampiezza - 0.35, z.ampiezza + 0.18, d);
  return lungo * giro;
}

function pesiPer(parte: Parte, primari: Muscolo[], secondari: Muscolo[]) {
  const zone = (lista: Muscolo[]) => lista.flatMap((m) => (ZONE[m]?.parte === parte ? ZONE[m]!.zone : []));
  const zp = zone(primari), zs = zone(secondari.filter((m) => !primari.includes(m)));
  return (t: number, ang: number): [number, number] => [
    zp.reduce((m, z) => Math.max(m, pesoZona(z, t, ang)), 0),
    zs.reduce((m, z) => Math.max(m, pesoZona(z, t, ang)), 0),
  ];
}

/** Materiale della pelle: titanio satinato con i muscoli allenati in rosso. */
export function materialePelle() {
  const uForza = { value: 1 };
  const mat = new THREE.MeshStandardMaterial({ color: '#a3a9b7', roughness: 0.42, metalness: 0.14 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uForza = uForza;
    sh.uniforms.uRosso = { value: new THREE.Color('#ff2440') };
    sh.uniforms.uRosa = { value: new THREE.Color('#ff98a4') };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPrim;\nattribute float aSec;\nvarying float vPrim;\nvarying float vSec;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrim = aPrim; vSec = aSec;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uForza;\nuniform vec3 uRosso;\nuniform vec3 uRosa;\nvarying float vPrim;\nvarying float vSec;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uRosa, clamp(vSec, 0.0, 1.0) * 0.72);\n  diffuseColor.rgb = mix(diffuseColor.rgb, uRosso, clamp(vPrim, 0.0, 1.0) * 0.96);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uRosso * clamp(vPrim, 0.0, 1.0) * (0.1 + 0.5 * uForza);');
  };
  return { mat, uForza };
}

export interface Scheletro3D {
  pelvi: V3; su: V3; fronte: V3;
  spalle: [V3, V3]; gomiti: [V3, V3]; polsi: [V3, V3];
  anche: [V3, V3]; ginocchia: [V3, V3]; caviglie: [V3, V3]; piedi: [V3, V3];
  testaSu: V3; testaFronte: V3;
}

const ASSE_Z = new THREE.Vector3(0, 0, 1);
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

/** Posiziona una parte: origine in `da`, asse Y verso `a`, asse X verso `davanti` (reso perpendicolare). */
function colloca(m: THREE.Object3D, da: V3, verso: V3, davanti: V3, lunghezzaProgetto?: number) {
  _y.copy(verso).sub(da);
  const lung = _y.length();
  _y.normalize();
  _x.copy(davanti).addScaledVector(_y, -davanti.dot(_y));
  if (_x.lengthSq() < 1e-6) _x.copy(ASSE_Z).cross(_y);
  _x.normalize();
  _z.crossVectors(_x, _y);
  m.matrix.makeBasis(_x, _y, _z);
  if (lunghezzaProgetto) {
    const k = lung / lunghezzaProgetto;
    m.matrix.scale(new THREE.Vector3(1, k, 1));
  }
  m.matrix.setPosition(da);
  m.matrixWorldNeedsUpdate = true;
}

/** "Davanti" di un arto: dalla piega dell'articolazione, o dal busto se l'arto è dritto. */
function davantiArto(prossimo: V3, giunto: V3, distale: V3, riserva: V3, segno: number): V3 {
  const a = giunto.clone().sub(prossimo).normalize();
  const b = distale.clone().sub(giunto).normalize();
  const piega = b.clone().addScaledVector(a, -b.dot(a));
  const forza = Math.min(1, piega.length() / 0.35);
  const r = riserva.clone().addScaledVector(a, -riserva.dot(a)).normalize();
  if (piega.lengthSq() > 1e-6) piega.normalize().multiplyScalar(segno);
  return r.multiplyScalar(1 - forza).add(piega.multiplyScalar(forza));
}

export class Corpo3D {
  gruppo = new THREE.Group();
  private parti: Record<string, THREE.Mesh> = {};
  private materiale = materialePelle();
  private scarpa = new THREE.MeshStandardMaterial({ color: '#2a2c33', roughness: 0.55, metalness: 0.1 });
  private suola = new THREE.MeshStandardMaterial({ color: '#eceef3', roughness: 0.6 });
  private capelli = new THREE.MeshStandardMaterial({ color: '#1b1c21', roughness: 0.85 });

  constructor(primari: Muscolo[], secondari: Muscolo[]) {
    const pelle = this.materiale.mat;
    const aggiungi = (nome: string, g: THREE.BufferGeometry, mat: THREE.Material = pelle) => {
      const m = new THREE.Mesh(g, mat);
      m.matrixAutoUpdate = false;
      m.castShadow = true;
      m.receiveShadow = true;
      this.parti[nome] = m;
      this.gruppo.add(m);
      return m;
    };
    const p = (parte: Parte) => pesiPer(parte, primari, secondari);
    aggiungi('busto', volume(A_BUSTO, 50, 40, 56, 2.25, p('busto')));
    aggiungi('collo', volume(A_COLLO, 10, 24, 8));
    aggiungi('testa', volume(A_TESTA, 22, 32, 24, 2.1));
    const omero = volume(A_OMERO, 28, 28, 36, 2.2, p('omero'));
    const avamb = volume(A_AVAMBRACCIO, 26, 26, 30, 2.2, p('avambraccio'));
    const mano = volume(A_MANO, 9, 20, 10, 2.6);
    const femore = volume(A_FEMORE, 38, 30, 40, 2.2, p('femore'));
    const tibia = volume(A_TIBIA, 36, 28, 36, 2.2, p('tibia'));
    const scarpa = volume(A_SCARPA, 15, 24, 18, 2.6);
    const suola = volume(A_SUOLA, 15.2, 24, 14, 3.2);
    for (const [lato, spec] of [['S', false], ['D', true]] as const) {
      const g = (x: THREE.BufferGeometry) => (spec ? specchio(x) : x);
      aggiungi(`omero${lato}`, g(omero));
      aggiungi(`avambraccio${lato}`, g(avamb));
      aggiungi(`mano${lato}`, g(mano));
      aggiungi(`femore${lato}`, g(femore));
      aggiungi(`tibia${lato}`, g(tibia));
      aggiungi(`scarpa${lato}`, g(scarpa), this.scarpa);
      aggiungi(`suola${lato}`, g(suola), this.suola);
    }
    // capelli corti, naso e orecchie
    const cap = new THREE.SphereGeometry(10.2, 32, 16, 0, Math.PI * 2, 0, 1.22);
    cap.scale(0.98, 0.78, 0.9);
    const capelli = new THREE.Mesh(cap, this.capelli);
    capelli.position.set(-1.6, 12.6, 0);
    capelli.rotation.z = 0.32;
    const naso = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8), pelle);
    naso.scale.set(1.2, 1.5, 0.9);
    naso.position.set(9.4, 9.6, 0);
    const orecchioS = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 8), pelle);
    orecchioS.scale.set(0.8, 1.2, 0.45);
    orecchioS.position.set(-0.6, 10.6, 8.3);
    const orecchioD = orecchioS.clone();
    orecchioD.position.z = -8.3;
    const testa = this.parti.testa;
    for (const x of [capelli, naso, orecchioS, orecchioD]) { x.castShadow = true; testa.add(x); }
  }

  /** Intensità del rosso (0..1): sale quando il muscolo si contrae. */
  set forza(v: number) { this.materiale.uForza.value = v; }

  aggiorna(s: Scheletro3D) {
    const P = this.parti;
    const spallaC = s.spalle[0].clone().add(s.spalle[1]).multiplyScalar(0.5);
    colloca(P.busto, s.pelvi, spallaC, s.fronte);
    const baseCollo = spallaC.clone().addScaledVector(s.su, 3.5);
    colloca(P.collo, baseCollo, baseCollo.clone().addScaledVector(s.testaSu, 10), s.testaFronte);
    const baseTesta = baseCollo.clone().addScaledVector(s.testaSu, 7.5);
    colloca(P.testa, baseTesta, baseTesta.clone().addScaledVector(s.testaSu, 22), s.testaFronte);
    for (let i = 0; i < 2; i++) {
      const L = i === 0 ? 'S' : 'D';
      const davB = davantiArto(s.spalle[i], s.gomiti[i], s.polsi[i], s.fronte, 1);
      colloca(P[`omero${L}`], s.spalle[i], s.gomiti[i], davB);
      colloca(P[`avambraccio${L}`], s.gomiti[i], s.polsi[i], davB);
      const dirAv = s.polsi[i].clone().sub(s.gomiti[i]).normalize();
      colloca(P[`mano${L}`], s.polsi[i], s.polsi[i].clone().addScaledVector(dirAv, 9), davB);
      const davG = davantiArto(s.anche[i], s.ginocchia[i], s.caviglie[i], s.fronte, -1);
      colloca(P[`femore${L}`], s.anche[i], s.ginocchia[i], davG);
      colloca(P[`tibia${L}`], s.ginocchia[i], s.caviglie[i], davG);
      // scarpa: dal tallone verso la punta, il collo del piede guarda verso il ginocchio
      const dir = s.piedi[i];
      const tallone = s.caviglie[i].clone().addScaledVector(dir, -3.2);
      const versoGin = s.ginocchia[i].clone().sub(s.caviglie[i]).normalize();
      const sottoCaviglia = tallone.clone().addScaledVector(versoGin, -2.2);
      colloca(P[`scarpa${L}`], sottoCaviglia, sottoCaviglia.clone().addScaledVector(dir, 15), versoGin);
      colloca(P[`suola${L}`], sottoCaviglia.clone().addScaledVector(versoGin, -2), sottoCaviglia.clone().addScaledVector(versoGin, -2).addScaledVector(dir, 15.2), versoGin);
    }
  }

  dispose() {
    for (const m of Object.values(this.parti)) {
      m.geometry.dispose();
      m.children.forEach((c) => (c as THREE.Mesh).geometry?.dispose());
    }
    this.materiale.mat.dispose(); this.scarpa.dispose(); this.suola.dispose(); this.capelli.dispose();
  }
}
