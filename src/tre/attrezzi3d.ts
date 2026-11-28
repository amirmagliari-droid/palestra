// Attrezzi 3D: costruiti attorno allo scheletro e aggiornati a ogni fotogramma (bilanciere sulle mani, cavi tesi).
// Sulle panche e sui sedili c'è il goniometro con i gradi, disegnato nella scena.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Scheletro3D } from './corpo3d';

type V3 = THREE.Vector3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const PAVIMENTO = -4;
export type Aggiorna = (s: Scheletro3D, t: number) => void;

const M = {
  metallo: new THREE.MeshStandardMaterial({ color: '#8f939e', metalness: 0.9, roughness: 0.3 }),
  cromo: new THREE.MeshStandardMaterial({ color: '#e1e4eb', metalness: 1, roughness: 0.14 }),
  telaio: new THREE.MeshStandardMaterial({ color: '#2c2e36', metalness: 0.55, roughness: 0.4 }),
  cuscino: new THREE.MeshStandardMaterial({ color: '#1e1f25', metalness: 0.05, roughness: 0.55 }),
  cucitura: new THREE.MeshStandardMaterial({ color: '#3a3c45', roughness: 0.6 }),
  disco: new THREE.MeshStandardMaterial({ color: '#17181c', metalness: 0.25, roughness: 0.6 }),
  bordo: new THREE.MeshStandardMaterial({ color: '#3b3d46', metalness: 0.4, roughness: 0.45 }),
  giallo: new THREE.MeshStandardMaterial({ color: '#d9a400', metalness: 0.35, roughness: 0.4 }),
  pila: new THREE.MeshStandardMaterial({ color: '#25262d', metalness: 0.6, roughness: 0.35 }),
  cavo: new THREE.MeshStandardMaterial({ color: '#d5d8e0', metalness: 0.85, roughness: 0.25 }),
  corda: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.9 }),
  tappeto: new THREE.MeshStandardMaterial({ color: '#1a1b20', roughness: 0.95 }),
};

const ombre = <T extends THREE.Object3D>(o: T): T => { o.traverse((x) => { if ((x as THREE.Mesh).isMesh) { x.castShadow = true; x.receiveShadow = true; } }); return o; };

/** Cilindro tra due punti (rifatto quando i punti cambiano con `sposta`). */
function asta(a: V3, b: V3, r: number, mat: THREE.Material, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), mat);
  sposta(m, a, b);
  return ombre(m);
}
const _d = new THREE.Vector3(), _su = new THREE.Vector3(0, 1, 0);
function sposta(m: THREE.Object3D, a: V3, b: V3) {
  _d.copy(b).sub(a);
  const l = _d.length();
  m.position.copy(a).addScaledVector(_d, 0.5);
  m.quaternion.setFromUnitVectors(_su, _d.normalize());
  m.scale.set(1, Math.max(0.001, l), 1);
}
/** Imbottitura (cuscino) tra due punti, larga `larg` di lato e spessa `sp`, con la faccia rivolta verso `normale`. */
function cuscino(a: V3, b: V3, larg: number, sp: number, normale = V(0, 1, 0)) {
  const g = new THREE.Group();
  const l = a.distanceTo(b);
  const corpo = new THREE.Mesh(new RoundedBoxGeometry(l, sp, larg, 4, Math.min(2.4, sp * 0.45)), M.cuscino);
  const cuc = new THREE.Mesh(new RoundedBoxGeometry(l - 2, 0.3, larg - 3, 1, 0.1), M.cucitura);
  cuc.position.y = sp / 2 - 0.1;
  g.add(corpo, cuc);
  const asseX = b.clone().sub(a).normalize();
  const asseY = normale.clone().addScaledVector(asseX, -normale.dot(asseX)).normalize();
  const asseZ = new THREE.Vector3().crossVectors(asseX, asseY);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(asseX, asseY, asseZ));
  g.position.copy(a).add(b).multiplyScalar(0.5);
  return ombre(g);
}
function scatola(w: number, h: number, d: number, mat: THREE.Material, r = 0.8) {
  return ombre(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), mat));
}

/** Disco del bilanciere: faccia nera, bordo, mozzo cromato (asse lungo Z). */
function disco(r: number, sp = 3.2) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(r, r, sp, 40), M.disco);
  const bordo = new THREE.Mesh(new THREE.TorusGeometry(r - 0.5, 0.7, 8, 40), M.bordo);
  bordo.rotation.x = Math.PI / 2;
  const mozzo = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, sp + 0.6, 24), M.cromo);
  corpo.rotation.x = Math.PI / 2; mozzo.rotation.x = Math.PI / 2;
  bordo.position.z = sp / 2; const bordo2 = bordo.clone(); bordo2.position.z = -sp / 2;
  g.add(corpo, bordo, bordo2, mozzo);
  return ombre(g);
}
/** Bilanciere lungo Z con dischi alle estremità; si posiziona al centro delle mani. */
function bilanciere(lungo = 96, rDisco = 15, nDischi = 1) {
  const g = new THREE.Group();
  const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, lungo, 16), M.cromo);
  barra.rotation.x = Math.PI / 2;
  g.add(barra);
  for (const s of [1, -1]) {
    for (let k = 0; k < nDischi; k++) {
      const d = disco(rDisco - k * 2.5);
      d.position.z = s * (lungo / 2 - 10 - k * 3.4);
      g.add(d);
    }
    const coll = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2, 16), M.metallo);
    coll.rotation.x = Math.PI / 2; coll.position.z = s * (lungo / 2 - 15 - nDischi * 3.4);
    g.add(coll);
  }
  return ombre(g);
}
/** Manubrio esagonale con impugnatura zigrinata (asse lungo Y del gruppo). */
function manubrio(rTesta = 4.2) {
  const g = new THREE.Group();
  const man = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 11, 14), M.cromo);
  g.add(man);
  for (const s of [1, -1]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(rTesta, rTesta, 4.4, 6), M.disco);
    t.position.y = s * 7.6;
    const anello = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.8, 16), M.metallo);
    anello.position.y = s * 5.2;
    g.add(t, anello);
  }
  return ombre(g);
}
function colonna(x: number, z: number, hCarrucola: number) {
  const g = new THREE.Group();
  const alto = Math.max(hCarrucola + 12, 150);
  for (const dz of [-6, 6]) g.add(asta(V(x, PAVIMENTO, z + dz), V(x, alto, z + dz), 1.6, M.telaio));
  g.add(asta(V(x, alto, z - 7), V(x, alto, z + 7), 1.8, M.telaio));
  const base = scatola(22, 2, 26, M.telaio); base.position.set(x, PAVIMENTO + 1, z); g.add(base);
  for (let i = 0; i < 14; i++) {
    const p = scatola(9, 2.6, 11, M.pila, 0.4);
    p.position.set(x, PAVIMENTO + 3 + i * 3, z);
    g.add(p);
  }
  const perno = scatola(3, 1, 3, M.giallo); perno.position.set(x + 5.5, PAVIMENTO + 3 + 6 * 3, z); g.add(perno);
  for (const dz of [-2.6, 2.6]) g.add(asta(V(x, PAVIMENTO + 2, z + dz), V(x, alto, z + dz), 0.45, M.cromo, 8));
  const carr = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.6, 24), M.metallo);
  carr.rotation.z = Math.PI / 2; carr.rotation.y = Math.PI / 2;
  carr.position.set(x + 3, hCarrucola, z);
  g.add(ombre(carr));
  return { gruppo: g, carrucola: V(x + 3, hCarrucola, z) };
}
function cavo() { return asta(V(0, 0, 0), V(0, 1, 0), 0.42, M.cavo, 8); }
function maniglia() {
  const g = new THREE.Group();
  const presa = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 9, 12), M.corda);
  const arco = new THREE.Mesh(new THREE.TorusGeometry(5, 0.5, 8, 20, Math.PI), M.metallo);
  arco.position.y = 0; arco.rotation.z = Math.PI / 2;
  g.add(presa, arco);
  return ombre(g);
}

/** Etichetta con i gradi, sempre rivolta verso chi guarda. */
function etichetta(testo: string) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(10,11,8,0.88)';
  const r = 46;
  x.beginPath(); x.moveTo(r, 14); x.arcTo(242, 14, 242, 114, r); x.arcTo(242, 114, 14, 114, r); x.arcTo(14, 114, 14, 14, r); x.arcTo(14, 14, 242, 14, r); x.fill();
  x.strokeStyle = '#d4ff3a'; x.lineWidth = 6; x.stroke();
  x.fillStyle = '#d4ff3a'; x.font = '800 70px -apple-system, Helvetica, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(testo, 128, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(20, 10, 1);
  s.renderOrder = 10;
  return s;
}
/** Goniometro: linea orizzontale di riferimento, arco e gradi, davanti all'attrezzo. */
export function goniometro(centro: V3, daGradi: number, aGradi: number, raggio = 18, testo?: string) {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: '#d4ff3a', transparent: true, opacity: 0.95, depthTest: false });
  const tratt = new THREE.LineDashedMaterial({ color: '#d4ff3a', dashSize: 2, gapSize: 1.6, transparent: true, opacity: 0.7, depthTest: false });
  const p: V3[] = [];
  const n = 32;
  for (let i = 0; i <= n; i++) {
    const a = THREE.MathUtils.degToRad(daGradi + ((aGradi - daGradi) * i) / n);
    p.push(V(centro.x + Math.cos(a) * raggio, centro.y + Math.sin(a) * raggio, centro.z));
  }
  const arco = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), mat);
  const ad = THREE.MathUtils.degToRad(daGradi), aa = THREE.MathUtils.degToRad(aGradi);
  const base = new THREE.Line(new THREE.BufferGeometry().setFromPoints([centro, V(centro.x + Math.cos(ad) * raggio * 1.5, centro.y + Math.sin(ad) * raggio * 1.5, centro.z)]), tratt);
  base.computeLineDistances();
  const lato = new THREE.Line(new THREE.BufferGeometry().setFromPoints([centro, V(centro.x + Math.cos(aa) * raggio * 1.5, centro.y + Math.sin(aa) * raggio * 1.5, centro.z)]), mat);
  arco.renderOrder = base.renderOrder = lato.renderOrder = 9;
  g.add(arco, base, lato);
  const mezzo = THREE.MathUtils.degToRad((daGradi + aGradi) / 2);
  const e = etichetta(testo ?? `${Math.round(Math.abs(aGradi - daGradi))}°`);
  e.position.set(centro.x + Math.cos(mezzo) * (raggio + 12), centro.y + Math.sin(mezzo) * (raggio + 12), centro.z);
  g.add(e);
  return g;
}

// ── Pezzi ricorrenti ──
const medio = (a: V3, b: V3) => a.clone().add(b).multiplyScalar(0.5);
/** Panca regolabile: schienale lungo il busto (inclinazione `gradi`), seduta orizzontale, telaio e goniometro. */
function pancaSchiena(g: THREE.Group, s0: Scheletro3D, gradi: number, conGoniometro = true, lunghezza = 66) {
  const sotto = s0.fronte.clone().multiplyScalar(-14.2);
  const a = s0.pelvi.clone().add(sotto).addScaledVector(s0.su, -4);
  const b = a.clone().addScaledVector(s0.su, lunghezza);
  g.add(cuscino(a, b, 26, 5.5, s0.fronte));
  // seduta
  const ySed = s0.pelvi.y - 13.6;
  const cerniera = V(a.x, ySed, 0);
  const sedA = V(cerniera.x - 4, ySed, 0), sedB = V(cerniera.x + 30, ySed, 0);
  if (gradi > 4) g.add(cuscino(sedA, sedB, 26, 5.5));
  // telaio
  const piede1 = V(sedB.x - 4, PAVIMENTO, 0), piede2 = V(b.x + 8, PAVIMENTO, 0);
  g.add(asta(V(sedA.x + 10, ySed - 3, 0), V(sedA.x + 10, PAVIMENTO, 0), 1.7, M.telaio));
  g.add(asta(V(piede2.x, PAVIMENTO + 1, 0), V(piede1.x + 6, PAVIMENTO + 1, 0), 1.6, M.telaio));
  if (gradi > 4) g.add(asta(a.clone().addScaledVector(s0.su, lunghezza * 0.55).addScaledVector(s0.fronte, -3), V(sedA.x + 10, ySed - 6, 0), 1.3, M.telaio));
  for (const z of [-11, 11]) g.add(asta(V(piede2.x, PAVIMENTO + 1, z), V(piede1.x + 6, PAVIMENTO + 1, z), 1.1, M.telaio));
  if (conGoniometro) {
    const c = V(cerniera.x, ySed + 2.5, 30);
    g.add(goniometro(c, 180, 180 - gradi, 17));
  }
  return { cerniera, ySed };
}
/** Panca piana sotto la schiena o come appoggio. */
function pancaPiana(g: THREE.Group, xa: number, xb: number, y: number, larg = 26) {
  g.add(cuscino(V(xa, y, 0), V(xb, y, 0), larg, 5.5));
  for (const x of [xa + 8, xb - 8]) {
    g.add(asta(V(x, y - 3, 0), V(x, PAVIMENTO + 1, 0), 1.6, M.telaio));
    g.add(asta(V(x, PAVIMENTO + 1, -11), V(x, PAVIMENTO + 1, 11), 1.4, M.telaio));
  }
}
/** Multipower: due guide verticali con il bilanciere che le segue. */
function multipower(g: THREE.Group, x: number, conGoniometro = false) {
  void conGoniometro;
  for (const z of [-56, 56]) {
    g.add(asta(V(x, PAVIMENTO, z), V(x, 182, z), 1.5, M.cromo));
    g.add(asta(V(x - 12, PAVIMENTO, z), V(x - 12, 186, z), 2.2, M.telaio));
    g.add(asta(V(x + 12, PAVIMENTO, z), V(x + 12, 186, z), 2.2, M.telaio));
    g.add(asta(V(x - 14, 186, z), V(x + 14, 186, z), 2.4, M.telaio));
    const fermo = scatola(5, 2, 4, M.giallo); fermo.position.set(x, 26, z); g.add(fermo);
  }
  g.add(asta(V(x, 186, -58), V(x, 186, 58), 2.4, M.telaio));
  const barra = bilanciere(120, 15, 2);
  const carrelli = [-56, 56].map((z) => { const c = scatola(5, 6, 4, M.metallo); c.position.z = z; barra.add(c); return c; });
  void carrelli;
  g.add(barra);
  return (centro: V3) => { barra.position.set(x, centro.y, 0); };
}

/** Attrezzi per esercizio. Ritorna la funzione che li aggiorna a ogni fotogramma. */
export function costruisciAttrezzi(id: string, g: THREE.Group, s0: Scheletro3D): Aggiorna {
  const mani = (s: Scheletro3D) => medio(s.polsi[0], s.polsi[1]);
  // centro presa: un poco oltre il polso, dentro il pugno
  const presa = (s: Scheletro3D, i: number) => {
    const d = s.polsi[i].clone().sub(s.gomiti[i]).normalize();
    return s.polsi[i].clone().addScaledVector(d, 4);
  };
  const conManubri = (asse: 'z' | 'x' | 'martello', rTesta = 4.2): Aggiorna => {
    const m = [manubrio(rTesta), manubrio(rTesta)];
    g.add(...m);
    return (s) => {
      for (let i = 0; i < 2; i++) {
        const p = presa(s, i);
        const av = s.polsi[i].clone().sub(s.gomiti[i]).normalize();
        let ax = asse === 'z' ? V(0, 0, 1) : asse === 'x' ? V(1, 0, 0) : new THREE.Vector3().crossVectors(av, V(0, 0, 1)).normalize();
        if (ax.lengthSq() < 0.1) ax = V(1, 0, 0);
        m[i].position.copy(p);
        m[i].quaternion.setFromUnitVectors(_su, ax);
      }
    };
  };
  const conBilanciere = (lungo = 100, r = 15, n = 1): Aggiorna => {
    const b = bilanciere(lungo, r, n);
    g.add(b);
    return (s) => { b.position.copy(medio(presa(s, 0), presa(s, 1))).setZ(0); };
  };
  const conCavo = (pulley: V3, attacco: 'maniglie' | 'corda' | 'barra'): Aggiorna => {
    const c = cavo(); g.add(c);
    const extra: THREE.Object3D[] = [];
    if (attacco === 'maniglie') { const a = maniglia(), b = maniglia(); g.add(a, b); extra.push(a, b); }
    const corda = [cavo(), cavo()].map((x) => { (x as THREE.Mesh).material = M.corda; (x as THREE.Mesh).scale.x = 3; return x; });
    if (attacco === 'corda') g.add(...corda);
    const barra = asta(V(0, 0, -16), V(0, 0, 16), 1.1, M.cromo);
    if (attacco === 'barra') g.add(barra);
    return (s) => {
      const p0 = presa(s, 0), p1 = presa(s, 1), m = medio(p0, p1);
      sposta(c, pulley, attacco === 'maniglie' ? p0 : m);
      if (attacco === 'corda') {
        const nodo = m.clone().lerp(pulley, 0.08);
        sposta(corda[0], nodo, p0); sposta(corda[1], nodo, p1);
        for (const x of corda) x.scale.x = x.scale.z = 2.6;
      }
      if (attacco === 'barra') { barra.position.copy(m); barra.quaternion.setFromUnitVectors(_su, V(0, 0, 1)); barra.scale.y = 34; }
    };
  };

  switch (id) {
    case 'panca-inclinata-mp':
    case 'panca-inclinata-manubri': {
      pancaSchiena(g, s0, 30);
      if (id === 'panca-inclinata-manubri') return conManubri('z');
      const muovi = multipower(g, mani(s0).x);
      return (s) => muovi(medio(presa(s, 0), presa(s, 1)));
    }
    case 'panca-piana': case 'panca-manubri': case 'chest-press': {
      const y = s0.pelvi.y - 14;
      pancaPiana(g, s0.pelvi.x - 62, s0.pelvi.x + 10, y);
      g.add(goniometro(V(s0.pelvi.x + 14, y + 2, 30), 180, 180, 1, '0°'));
      if (id === 'panca-manubri') return conManubri('z');
      for (const z of [-48, 48]) g.add(asta(V(s0.spalle[0].x - 6, PAVIMENTO, z), V(s0.spalle[0].x - 6, y + 46, z), 1.8, M.telaio));
      return conBilanciere(130, 15, 2);
    }
    case 'military-mp': case 'shoulder-press-manubri': {
      pancaSchiena(g, s0, 80, true, 62);
      if (id === 'shoulder-press-manubri') return conManubri('z');
      const muovi = multipower(g, mani(s0).x + 1);
      return (s) => muovi(medio(presa(s, 0), presa(s, 1)));
    }
    case 'rematore-petto-appoggio': {
      // cuscino sotto il petto, a 45°
      const a = s0.pelvi.clone().addScaledVector(s0.fronte, 14.6).addScaledVector(s0.su, 8);
      const b = a.clone().addScaledVector(s0.su, 44);
      g.add(cuscino(a, b, 28, 5.5, s0.fronte.clone().negate()));
      const piedeTel = V(a.x + 6, PAVIMENTO, 0);
      g.add(asta(a.clone().addScaledVector(s0.su, 10).addScaledVector(s0.fronte, 3), piedeTel, 1.7, M.telaio));
      g.add(asta(V(piedeTel.x - 24, PAVIMENTO + 1, 0), V(piedeTel.x + 24, PAVIMENTO + 1, 0), 1.6, M.telaio));
      g.add(goniometro(V(a.x - 6, a.y - 2, 32), 0, 45, 18));
      return conManubri('x', 4.6);
    }
    case 'croci-cavi': {
      const sx = colonna(-10, 78, 168), dx = colonna(-10, -78, 168);
      g.add(sx.gruppo, dx.gruppo);
      const cv = [cavo(), cavo()], mn = [maniglia(), maniglia()];
      g.add(...cv, ...mn);
      return (s) => {
        for (let i = 0; i < 2; i++) {
          const p = presa(s, i);
          sposta(cv[i], i === 0 ? sx.carrucola : dx.carrucola, p);
          mn[i].position.copy(p);
          mn[i].quaternion.setFromUnitVectors(_su, s.polsi[i].clone().sub(s.gomiti[i]).normalize().cross(V(1, 0, 0)).normalize());
        }
      };
    }
    case 'lat-machine': {
      const ySed = s0.pelvi.y - 13.6;
      g.add(cuscino(V(s0.pelvi.x - 14, ySed, 0), V(s0.pelvi.x + 18, ySed, 0), 30, 5.5));
      g.add(asta(V(s0.pelvi.x, ySed - 3, 0), V(s0.pelvi.x, PAVIMENTO, 0), 2, M.telaio));
      // rulli sopra le ginocchia
      const gin = medio(s0.ginocchia[0], s0.ginocchia[1]);
      for (const z of [-11, 11]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 12, 20), M.cuscino);
        r.rotation.x = Math.PI / 2; r.position.set(gin.x - 6, gin.y + 9.5, z);
        g.add(ombre(r));
      }
      g.add(asta(V(gin.x - 6, gin.y + 9.5, 0), V(s0.pelvi.x + 2, ySed - 2, 0), 1.6, M.telaio));
      // telaio con carrucola in alto
      const xT = s0.pelvi.x - 40;
      g.add(asta(V(xT, PAVIMENTO, 0), V(xT, 196, 0), 3, M.telaio));
      const xP = mani(s0).x;
      g.add(asta(V(xT, 196, 0), V(xP + 4, 196, 0), 2.6, M.telaio));
      const carr = V(xP, 192, 0);
      const ruota = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.6, 24), M.metallo);
      ruota.rotation.x = Math.PI / 2; ruota.position.copy(carr); g.add(ombre(ruota));
      const c = cavo(); g.add(c);
      const barra = new THREE.Group();
      barra.add(asta(V(0, 0, -34), V(0, 0, 34), 1.1, M.cromo));
      for (const s of [1, -1]) barra.add(asta(V(0, 0, s * 34), V(0, -5, s * 46), 1.1, M.cromo));
      for (const s of [1, -1]) { const imp = asta(V(0, -1, s * 36), V(0, -4.4, s * 44), 1.7, M.corda); barra.add(imp); }
      g.add(ombre(barra));
      return (s) => {
        const m = medio(presa(s, 0), presa(s, 1)).setZ(0);
        barra.position.copy(m).add(V(0, 2.2, 0));
        sposta(c, carr, barra.position);
      };
    }
    case 'pushdown': case 'pushdown-corda': {
      const col = colonna(64, 0, 176);
      g.add(col.gruppo);
      return conCavo(col.carrucola, id === 'pushdown' ? 'barra' : 'corda');
    }
    case 'estensioni-testa': {
      const col = colonna(-72, 0, 118);
      g.add(col.gruppo);
      return conCavo(col.carrucola, 'corda');
    }
    case 'crunch-cavi': {
      const col = colonna(-70, 0, 176);
      g.add(col.gruppo);
      const tap = scatola(70, 1.4, 34, M.tappeto, 0.6); tap.position.set(s0.pelvi.x - 10, PAVIMENTO + 0.7, 0); g.add(tap);
      return conCavo(col.carrucola, 'corda');
    }
    case 'face-pull': {
      const col = colonna(84, 0, 128);
      g.add(col.gruppo);
      return conCavo(col.carrucola, 'corda');
    }
    case 'pulley': {
      const y = s0.pelvi.y - 13.6;
      pancaPiana(g, s0.pelvi.x - 30, s0.pelvi.x + 30, y, 28);
      const pedana = scatola(4, 22, 34, M.telaio); pedana.position.set(s0.caviglie[0].x + 6, y + 6, 0); pedana.rotation.z = 0.3; g.add(pedana);
      const col = colonna(90, 0, y + 18);
      g.add(col.gruppo);
      return conCavo(col.carrucola, 'maniglie');
    }
    case 'curl-cavi': {
      const col = colonna(44, 0, 6);
      g.add(col.gruppo);
      return conCavo(col.carrucola, 'barra');
    }
    case 'alzate-laterali': return conManubri('x', 3.6);
    case 'alzate-posteriori': return conManubri('x', 3.6);
    case 'curl-manubri': return conManubri('z', 4.2);
    case 'curl-martello': return conManubri('martello', 4.2);
    case 'curl-bilanciere': return conBilanciere(70, 11, 1);
    case 'rematore-manubrio': return conManubri('x', 4.6);
    case 'rematore-bilanciere': case 'stacco-rumeno': return conBilanciere(130, 15, 1);
    case 'stacco': return conBilanciere(130, 18, 2);
    case 'lento-avanti': return conBilanciere(120, 13, 1);
    case 'french-press': {
      const y = s0.pelvi.y - 14;
      pancaPiana(g, s0.pelvi.x - 62, s0.pelvi.x + 10, y);
      return conBilanciere(70, 10, 1);
    }
    case 'squat': case 'calf': {
      const b = bilanciere(130, 15, id === 'squat' ? 2 : 1);
      g.add(b);
      if (id === 'calf') {
        const st = scatola(26, 6, 40, M.telaio, 1.2);
        st.position.set(s0.caviglie[0].x + 12, PAVIMENTO + 3, 0); g.add(st);
      }
      return (s) => {
        const c = medio(s.spalle[0], s.spalle[1]).addScaledVector(s.fronte, -8.5).addScaledVector(s.su, 2);
        b.position.copy(c).setZ(0);
      };
    }
    case 'hack-squat': {
      // slitta inclinata a 45°: guide dietro la schiena, schienale, spalliere e pedana
      const dir = s0.su.clone();
      const sotto = s0.fronte.clone().multiplyScalar(-14.5);
      const a = s0.pelvi.clone().add(sotto).addScaledVector(dir, -8);
      const schienale = cuscino(a, a.clone().addScaledVector(dir, 62), 28, 5.5, s0.fronte);
      g.add(schienale);
      // guide parallele alla schiena, dietro lo schienale: partono vicino alla pedana e salgono all'indietro
      const dietro = s0.fronte.clone().multiplyScalar(-7);
      const g0 = a.clone().add(dietro).addScaledVector(dir, -44);
      const base = V(g0.x + (PAVIMENTO + 2 - g0.y) * (dir.x / dir.y), PAVIMENTO + 2, 0);
      for (const z of [-18, 18]) g.add(asta(base.clone().setZ(z), base.clone().addScaledVector(dir, 170).setZ(z), 1.8, M.cromo));
      for (const z of [-18, 18]) g.add(asta(base.clone().addScaledVector(dir, 150).setZ(z), V(base.x + dir.x * 150, PAVIMENTO, z), 2, M.telaio));
      const ped = scatola(30, 3, 46, M.telaio, 1); ped.position.set(s0.caviglie[0].x + 4, PAVIMENTO + 2, 0); ped.rotation.z = 0.12; g.add(ped);
      g.add(goniometro(V(base.x, base.y + 1, 32), 180, 135, 20));
      const spall = [0, 1].map(() => { const p = scatola(8, 6, 10, M.cuscino, 2); g.add(p); return p; });
      return (s) => {
        const off = s.pelvi.clone().sub(s0.pelvi);
        schienale.position.copy(medio(a, a.clone().addScaledVector(dir, 62))).add(off);
        for (let i = 0; i < 2; i++) spall[i].position.copy(s.spalle[i]).addScaledVector(s.su, 5).addScaledVector(s.fronte, -2);
      };
    }
    case 'pressa': {
      // schienale reclinato, slitta sulle guide a 45°
      pancaSchiena(g, s0, Math.round(THREE.MathUtils.radToDeg(Math.atan2(s0.su.y, -s0.su.x))), false, 60);
      const dir = V(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4), 0);
      const base = V(s0.pelvi.x + 10, PAVIMENTO + 6, 0);
      for (const z of [-22, 22]) g.add(asta(base.clone().setZ(z), base.clone().addScaledVector(dir, 140).setZ(z), 1.8, M.cromo));
      g.add(goniometro(V(base.x + 6, base.y + 2, 34), 0, 45, 20));
      const slitta = scatola(4, 40, 52, M.telaio, 1);
      g.add(slitta);
      return (s) => {
        const p = medio(s.caviglie[0], s.caviglie[1]).addScaledVector(dir, 4);
        slitta.position.copy(p).setZ(0);
        slitta.rotation.z = Math.PI / 4;
      };
    }
    case 'leg-extension': case 'leg-curl-seduto': case 'leg-curl': {
      pancaSchiena(g, s0, Math.round(THREE.MathUtils.radToDeg(Math.atan2(s0.su.y, -s0.su.x))), false, 56);
      const rullo = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 30, 20), M.cuscino);
      rullo.rotation.x = Math.PI / 2; g.add(ombre(rullo));
      const leva = asta(V(0, 0, 0), V(0, 1, 0), 1.4, M.telaio); g.add(leva);
      const gin = medio(s0.ginocchia[0], s0.ginocchia[1]);
      const perno = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 36, 16), M.metallo);
      perno.rotation.x = Math.PI / 2; perno.position.set(gin.x, gin.y, 0); g.add(ombre(perno));
      if (id !== 'leg-extension') {
        const cos = scatola(16, 5, 32, M.cuscino, 2); cos.position.set(gin.x - 8, gin.y + 10, 0); g.add(cos);
      }
      const davanti = id === 'leg-extension';
      return (s) => {
        const c = medio(s.caviglie[0], s.caviglie[1]);
        const tib = c.clone().sub(medio(s.ginocchia[0], s.ginocchia[1])).normalize();
        const lato = new THREE.Vector3().crossVectors(tib, V(0, 0, 1)).multiplyScalar(davanti ? -6 : 6);
        rullo.position.copy(c).add(lato).setZ(0);
        sposta(leva, V(gin.x, gin.y, 18), rullo.position.clone().setZ(18));
      };
    }
    case 'calf-seduto': {
      const ySed = s0.pelvi.y - 13.6;
      g.add(cuscino(V(s0.pelvi.x - 14, ySed, 0), V(s0.pelvi.x + 24, ySed, 0), 28, 5.5));
      g.add(asta(V(s0.pelvi.x, ySed - 3, 0), V(s0.pelvi.x, PAVIMENTO, 0), 2, M.telaio));
      const st = scatola(18, 8, 40, M.telaio, 1.2); st.position.set(s0.caviglie[0].x + 10, PAVIMENTO + 4, 0); g.add(st);
      const pad = scatola(14, 5, 34, M.cuscino, 2); g.add(pad);
      return (s) => { const k = medio(s.ginocchia[0], s.ginocchia[1]); pad.position.set(k.x - 4, k.y + 8, 0); };
    }
    case 'bulgarian': case 'affondi': {
      if (id === 'bulgarian') pancaPiana(g, s0.caviglie[1].x - 22, s0.caviglie[1].x + 16, s0.caviglie[1].y - 2, 26);
      return conManubri('x', 4.4);
    }
    case 'hip-thrust': {
      pancaPiana(g, s0.spalle[0].x - 36, s0.spalle[0].x + 6, s0.spalle[0].y - 9);
      return conBilanciere(130, 15, 1);
    }
    case 'trazioni': case 'leg-raise': {
      const y = mani(s0).y + 2;
      for (const z of [-58, 58]) g.add(asta(V(-8, PAVIMENTO, z), V(-8, y + 4, z), 2.4, M.telaio));
      g.add(asta(V(-8, y, -60), V(-8, y, 60), 1.3, M.cromo));
      return () => {};
    }
    case 'dip': {
      const y = mani(s0).y - 1;
      for (const z of [-22, 22]) {
        g.add(asta(V(-40, y, z), V(40, y, z), 1.6, M.cromo));
        for (const x of [-36, 36]) g.add(asta(V(x, PAVIMENTO, z), V(x, y, z), 2, M.telaio));
      }
      return () => {};
    }
    case 'crunch': case 'plank': case 'piegamenti': {
      const tap = scatola(110, 1.4, 40, M.tappeto, 0.6); tap.position.set(s0.pelvi.x, PAVIMENTO + 0.7, 0); g.add(tap);
      return () => {};
    }
    case 'tapis-roulant': case 'cyclette': {
      const n = scatola(120, 6, 46, M.telaio, 2); n.position.set(0, PAVIMENTO + 3, 0); g.add(n);
      const nastro = scatola(112, 1, 38, M.tappeto, 0.4); nastro.position.set(0, PAVIMENTO + 6.4, 0); g.add(nastro);
      return () => {};
    }
    default:
      return () => {};
  }
}
