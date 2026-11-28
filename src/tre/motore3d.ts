// Motore della scena 3D: luci, ombre, pavimento, inquadratura, rotazione col dito e animazione dell'esercizio.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { morbido } from '../esecuzione/motore';
import type { Esecuzione } from '../esecuzione/Omino';
import { esecuzioneDi } from '../esecuzione/esercizi';
import type { Gruppo } from '../tipi';
import { Corpo3D } from './corpo3d';
import { scheletro3D } from './posa3d';
import { costruisciAttrezzi, PAVIMENTO, type Aggiorna } from './attrezzi3d';

const DURATE = { su: 1100, fermo1: 350, giu: 1700, fermo2: 450 };
const CICLO = DURATE.su + DURATE.fermo1 + DURATE.giu + DURATE.fermo2;
function avanzamento(ms: number): { t: number; fase: 0 | 1; ciclo: number } {
  const x = ms % CICLO;
  const ciclo = x / CICLO;
  if (x < DURATE.su) return { t: morbido(x / DURATE.su), fase: 0, ciclo };
  if (x < DURATE.su + DURATE.fermo1) return { t: 1, fase: 0, ciclo };
  if (x < DURATE.su + DURATE.fermo1 + DURATE.giu) return { t: 1 - morbido((x - DURATE.su - DURATE.fermo1) / DURATE.giu), fase: 1, ciclo };
  return { t: 0, fase: 1, ciclo };
}

export { supporta3D as supportaWebGL } from './supporto';

function texturePavimento() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(58,60,70,0.95)');
  g.addColorStop(0.55, 'rgba(34,35,42,0.6)');
  g.addColorStop(1, 'rgba(20,20,24,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Motore3D {
  readonly renderer: THREE.WebGLRenderer;
  private scena = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 3000);
  private contenuto = new THREE.Group();
  private corpo: Corpo3D | null = null;
  private attrezzi: Aggiorna = () => {};
  private def: Esecuzione | null = null;
  private bersaglio = new THREE.Vector3(0, 80, 0);
  private distanza = 360;
  private az = 36; private el = 10;
  private azUtente = 0; private elUtente = 0;
  private toccoAttivo: { x: number; y: number; az: number; el: number } | null = null;
  private ultimoTocco = 0;
  private inizio = performance.now();
  private raf = 0;
  private visibile = true;
  private sparisce = 0;
  onFase?: (fase: 0 | 1, ciclo: number) => void;
  private faseAttuale: 0 | 1 = 0;

  constructor(private canvas: HTMLCanvasElement, private opz: { fermo?: boolean; ombre?: boolean } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opz.fermo, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opz.fermo ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = opz.ombre !== false;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scena.environmentIntensity = 0.38;
    pm.dispose();

    this.scena.add(new THREE.HemisphereLight('#eef2ff', '#1c1c21', 0.85));
    const chiave = new THREE.DirectionalLight('#ffffff', 2.3);
    chiave.position.set(140, 260, 170);
    chiave.castShadow = true;
    chiave.shadow.mapSize.set(1024, 1024);
    const sc = chiave.shadow.camera;
    sc.left = -170; sc.right = 170; sc.top = 170; sc.bottom = -170; sc.near = 50; sc.far = 800;
    chiave.shadow.bias = -0.0006;
    chiave.shadow.radius = 4;
    this.scena.add(chiave);
    const controluce = new THREE.DirectionalLight('#ff5468', 0.7);
    controluce.position.set(-180, 140, -160);
    this.scena.add(controluce);
    const riempi = new THREE.DirectionalLight('#8fc4ff', 0.35);
    riempi.position.set(-140, 60, 180);
    this.scena.add(riempi);

    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.ShadowMaterial({ opacity: 0.42 }));
    ombra.rotation.x = -Math.PI / 2; ombra.position.y = PAVIMENTO + 0.05; ombra.receiveShadow = true;
    const disco = new THREE.Mesh(new THREE.CircleGeometry(170, 64), new THREE.MeshBasicMaterial({ map: texturePavimento(), transparent: true, depthWrite: false }));
    disco.rotation.x = -Math.PI / 2; disco.position.y = PAVIMENTO;
    this.scena.add(disco, ombra, this.contenuto);

    if (!opz.fermo) {
      canvas.addEventListener('pointerdown', this.giu);
      canvas.addEventListener('pointermove', this.muovi);
      canvas.addEventListener('pointerup', this.su);
      canvas.addEventListener('pointercancel', this.su);
      canvas.addEventListener('dblclick', this.riparti);
      document.addEventListener('visibilitychange', this.visibilita);
    }
  }

  // ── Rotazione col dito ──
  private giu = (e: PointerEvent) => {
    this.toccoAttivo = { x: e.clientX, y: e.clientY, az: this.azUtente, el: this.elUtente };
    this.canvas.setPointerCapture(e.pointerId);
  };
  private muovi = (e: PointerEvent) => {
    const t = this.toccoAttivo;
    if (!t) return;
    this.azUtente = THREE.MathUtils.clamp(t.az - (e.clientX - t.x) * 0.45, -130, 130);
    this.elUtente = THREE.MathUtils.clamp(t.el + (e.clientY - t.y) * 0.25, -8, 45);
    this.ultimoTocco = performance.now();
  };
  private su = () => { this.toccoAttivo = null; this.ultimoTocco = performance.now(); };
  private riparti = () => { this.azUtente = 0; this.elUtente = 0; };
  private visibilita = () => { this.visibile = document.visibilityState === 'visible'; };

  /** Prepara la scena per un esercizio (corpo con i muscoli giusti, attrezzi, inquadratura). */
  carica(esercizioId: string, gruppo?: Gruppo) {
    const { def } = esecuzioneDi(esercizioId, gruppo);
    this.def = def;
    if (this.corpo) { this.contenuto.remove(this.corpo.gruppo); this.corpo.dispose(); }
    for (const c of [...this.contenuto.children]) {
      this.contenuto.remove(c);
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    }
    this.corpo = new Corpo3D(def.primari, def.secondari ?? []);
    this.contenuto.add(this.corpo.gruppo);
    const s0 = scheletro3D(def, 0);
    const attrezzi = new THREE.Group();
    this.attrezzi = costruisciAttrezzi(esercizioId, attrezzi, s0);
    this.contenuto.add(attrezzi);
    // inquadratura: tutti i giunti all'inizio e alla fine del movimento
    const box = new THREE.Box3();
    for (const t of [0, 0.5, 1]) {
      const s = scheletro3D(def, t);
      for (const p of [s.pelvi, ...s.spalle, ...s.gomiti, ...s.polsi, ...s.ginocchia, ...s.caviglie]) box.expandByPoint(p);
      box.expandByPoint(s.spalle[0].clone().addScaledVector(s.testaSu, 32));
    }
    box.expandByPoint(new THREE.Vector3(box.min.x, PAVIMENTO, 0));
    const centro = box.getCenter(new THREE.Vector3());
    const dim = box.getSize(new THREE.Vector3());
    const cam = def.tre?.camera ?? {};
    this.bersaglio.copy(centro);
    const lato = Math.max(dim.y, dim.x * 0.92, 120);
    this.distanza = (cam.distanza ?? 1) * (lato * 0.62) / Math.tan(THREE.MathUtils.degToRad(15)) + 40;
    this.az = cam.az ?? (def.vista === 'fronte' ? 64 : 36);
    this.el = cam.el ?? 10;
    this.sparisce = performance.now();
    this.disegna(this.opz.fermo ? 0.85 : 0);
  }

  ridimensiona() {
    const w = this.canvas.clientWidth || this.canvas.width, h = this.canvas.clientHeight || this.canvas.height;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  disegna(t: number) {
    if (!this.def || !this.corpo) return;
    const s = scheletro3D(this.def, t);
    this.corpo.forza = this.def.statico ? 0.75 : 0.3 + 0.7 * t;
    this.corpo.aggiorna(s);
    this.attrezzi(s, t);
    const ora = performance.now();
    // dopo 4 s senza tocchi la vista torna piano al suo posto e oscilla appena
    const libero = !this.toccoAttivo && ora - this.ultimoTocco > 4000;
    if (libero) { this.azUtente *= 0.96; this.elUtente *= 0.96; }
    const oscilla = this.opz.fermo ? 0 : Math.sin((ora - this.inizio) / 2600) * 7;
    const az = THREE.MathUtils.degToRad(this.az + this.azUtente + (libero ? oscilla : 0));
    const el = THREE.MathUtils.degToRad(this.el + this.elUtente);
    const d = this.distanza;
    this.camera.position.set(this.bersaglio.x + Math.sin(az) * Math.cos(el) * d, this.bersaglio.y + Math.sin(el) * d, this.bersaglio.z + Math.cos(az) * Math.cos(el) * d);
    this.camera.lookAt(this.bersaglio);
    this.renderer.render(this.scena, this.camera);
  }

  avvia() {
    const giro = () => {
      this.raf = requestAnimationFrame(giro);
      if (!this.visibile || !this.def) return;
      const ms = performance.now() - this.inizio;
      const a = this.def.statico ? { t: 0.5 + Math.sin(ms / 700) * 0.5, fase: 0 as const, ciclo: 0 } : avanzamento(ms);
      if (a.fase !== this.faseAttuale) this.faseAttuale = a.fase;
      this.onFase?.(a.fase, a.ciclo);
      this.disegna(a.t);
      const dissolvenza = Math.min(1, (performance.now() - this.sparisce) / 500);
      this.canvas.style.opacity = String(dissolvenza);
    };
    this.raf = requestAnimationFrame(giro);
  }
  pausa(p: boolean) { this.visibile = !p && document.visibilityState === 'visible'; }

  /** Fotografia ferma (per le miniature). */
  foto(esercizioId: string, gruppo?: Gruppo, t = 0.85): string {
    this.carica(esercizioId, gruppo);
    this.disegna(t);
    return this.canvas.toDataURL('image/png');
  }

  distruggi() {
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener('pointerdown', this.giu);
    this.canvas.removeEventListener('pointermove', this.muovi);
    this.canvas.removeEventListener('pointerup', this.su);
    this.canvas.removeEventListener('pointercancel', this.su);
    this.canvas.removeEventListener('dblclick', this.riparti);
    document.removeEventListener('visibilitychange', this.visibilita);
    this.corpo?.dispose();
    this.scena.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
