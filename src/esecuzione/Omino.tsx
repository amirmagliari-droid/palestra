import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { interpola, morbido, scheletroFronte, scheletroProfilo, somma, type P, type Posa, type Scheletro } from './motore';
import { DefsFigura, FiguraFronte, FiguraProfilo, RaggiX } from './Figura';
import type { Opzioni3D } from '../tre/posa3d';

export type Muscolo =
  | 'petto' | 'pettoAlto' | 'pettoBasso' | 'dorsali' | 'trapezio' | 'lombari'
  | 'spalle' | 'spalleLaterali' | 'spallePost' | 'bicipiti' | 'tricipiti' | 'avambracci'
  | 'addome' | 'glutei' | 'quadricipiti' | 'femorali' | 'polpacci';

export const NOMI_MUSCOLI: Record<Muscolo, string> = {
  petto: 'Petto', pettoAlto: 'Petto alto', pettoBasso: 'Petto basso e centrale', dorsali: 'Dorsali',
  trapezio: 'Trapezio e romboidi', lombari: 'Lombari', spalle: 'Deltoidi anteriori',
  spalleLaterali: 'Deltoidi laterali', spallePost: 'Deltoidi posteriori', bicipiti: 'Bicipiti',
  tricipiti: 'Tricipiti', avambracci: 'Avambracci', addome: 'Addome', glutei: 'Glutei',
  quadricipiti: 'Quadricipiti', femorali: 'Femorali', polpacci: 'Polpacci',
};

export interface Esecuzione {
  vista?: 'profilo' | 'fronte';
  A: Posa;
  B: Posa;
  primari: Muscolo[];
  secondari?: Muscolo[];
  dietro?: (s: Scheletro, t: number) => ReactNode;
  davanti?: (s: Scheletro, t: number) => ReactNode;
  consigli: string[];
  pavimento?: boolean;
  /** Etichette delle due fasi: [andata, ritorno]. */
  fasi?: [string, string];
  /** Esercizio tenuto fermo (plank): l'omino respira appena. */
  statico?: boolean;
  /** Mani in linea retta (guide del multipower, cavi, lat machine) invece che ad arco. */
  lineare?: boolean;
  /** Parametri per la scena 3D: presa, gomiti, piedi, inquadratura. */
  tre?: Opzioni3D;
}

// ═══════════════ Attrezzi ═══════════════
const rot90 = (d: P): P => [-d[1], d[0]];

/** Telaio in metallo (w < 6) o imbottitura (w ≥ 6). */
export const Linea = ({ a, b, w = 4, o = 1 }: { a: P; b: P; w?: number; c?: string; o?: number }) => {
  const imbottita = w >= 6;
  const tratto = (larg: number, colore: string, op = 1) => (
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={colore} strokeWidth={larg} strokeLinecap="round" opacity={op} />
  );
  return (
    <g opacity={o}>
      {tratto(w + 1.2, imbottita ? '#121216' : '#1d1e23')}
      {tratto(w, imbottita ? '#2f3039' : '#585b66')}
      {tratto(w * 0.38, imbottita ? '#4b4d59' : '#a3a6b3', imbottita ? 0.9 : 0.75)}
    </g>
  );
};

/** Guida verticale del multipower, con fermi e attacchi. */
export const Guida = ({ x, y1 = 18, y2 = 184 }: { x: number; y1?: number; y2?: number }) => (
  <g>
    <line x1={x} y1={y1} x2={x} y2={y2} stroke="#1d1e23" strokeWidth={3.6} strokeLinecap="round" />
    <line x1={x} y1={y1} x2={x} y2={y2} stroke="#6b6e7a" strokeWidth={2.6} strokeLinecap="round" />
    <line x1={x - 0.5} y1={y1} x2={x - 0.5} y2={y2} stroke="#c9ccd6" strokeWidth={0.8} opacity={0.8} />
    <rect x={x - 6} y={y1 - 3} width={12} height={4} rx={1.5} fill="#3a3c45" />
    <rect x={x - 4.5} y={y2 - 26} width={9} height={3} rx={1} fill="#d8a400" opacity={0.85} />
  </g>
);

/** Colonna dei cavi: telaio, pacco pesi con perno, carrucola in alto. */
export const Colonna = ({ x, alto = 10 }: { x: number; alto?: number }) => (
  <g>
    <rect x={x - 8} y={alto} width={16} height={184 - alto} rx={2} fill="#17181c" stroke="#2c2d34" strokeWidth={0.8} />
    <line x1={x - 5} y1={alto + 4} x2={x - 5} y2={180} stroke="#7a7d89" strokeWidth={0.9} />
    <line x1={x + 5} y1={alto + 4} x2={x + 5} y2={180} stroke="#7a7d89" strokeWidth={0.9} />
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x={x - 6.2} y={182 - (i + 1) * 4.2} width={12.4} height={3.6} rx={0.8} fill={i === 5 ? '#2c2d35' : '#25262d'} stroke="#41434d" strokeWidth={0.5} />
    ))}
    <rect x={x - 7.6} y={182 - 6 * 4.2 + 1} width={3} height={1.6} rx={0.6} fill="#e33d4f" />
    <line x1={x} y1={alto + 2} x2={x} y2={182 - 12 * 4.2} stroke="#c9cbd4" strokeWidth={0.8} />
  </g>
);

/** Cavo con carrucola a raggi. */
export const Cavo = ({ da, a }: { da: P; a: P }) => (
  <g>
    <line x1={da[0]} y1={da[1]} x2={a[0]} y2={a[1]} stroke="#1b1c21" strokeWidth={1.8} opacity={0.6} />
    <line x1={da[0]} y1={da[1]} x2={a[0]} y2={a[1]} stroke="#d0d2da" strokeWidth={0.9} />
    <circle cx={da[0]} cy={da[1]} r={5.4} fill="#26272e" stroke="#8a8d99" strokeWidth={1.2} />
    {[0, 60, 120].map((g) => (
      <line key={g} x1={da[0] + Math.cos((g * Math.PI) / 180) * 4} y1={da[1] + Math.sin((g * Math.PI) / 180) * 4}
        x2={da[0] - Math.cos((g * Math.PI) / 180) * 4} y2={da[1] - Math.sin((g * Math.PI) / 180) * 4} stroke="#5b5e69" strokeWidth={0.7} />
    ))}
    <circle cx={da[0]} cy={da[1]} r={1.6} fill="#c9ccd6" />
  </g>
);

/** Disco del bilanciere visto di fronte: bordo, anello, impugnature, mozzo. */
export const Disco = ({ p, r = 12, velato }: { p: P; r?: number; velato?: boolean }) => (
  <g filter="url(#att-ombra)" opacity={velato ? 0.55 : 1}>
    <circle cx={p[0]} cy={p[1]} r={r} fill="#1d1e24" stroke="#5f626d" strokeWidth={1.1} />
    <circle cx={p[0]} cy={p[1]} r={r * 0.84} fill="#272830" stroke="#3b3d46" strokeWidth={0.6} />
    {[0, 120, 240].map((g) => {
      const x = p[0] + Math.cos(((g - 90) * Math.PI) / 180) * r * 0.58;
      const y = p[1] + Math.sin(((g - 90) * Math.PI) / 180) * r * 0.58;
      return <ellipse key={g} cx={x} cy={y} rx={r * 0.2} ry={r * 0.11} transform={`rotate(${g} ${x} ${y})`} fill="#0f1013" />;
    })}
    <circle cx={p[0]} cy={p[1]} r={r * 0.3} fill="#8d909c" stroke="#c4c7d1" strokeWidth={0.5} />
    <circle cx={p[0]} cy={p[1]} r={r * 0.14} fill="#e2e4ea" />
  </g>
);

/** Manubrio esagonale: di fronte (presa prona/supina) o di lato (presa a martello). */
export const Manubrio = ({ p, verticale }: { p: P; verticale?: boolean }) => {
  const esagono = (cx: number, cy: number, r: number) => Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
  if (verticale) {
    return (
      <g filter="url(#att-ombra)">
        <rect x={p[0] - 1.3} y={p[1] - 7.5} width={2.6} height={15} rx={1.2} fill="#a2a5b1" />
        {[-4, -2, 0, 2, 4].map((k) => <line key={k} x1={p[0] - 1.3} y1={p[1] + k} x2={p[0] + 1.3} y2={p[1] + k + 0.6} stroke="#6b6e79" strokeWidth={0.4} />)}
        <rect x={p[0] - 5} y={p[1] - 13} width={10} height={6} rx={1.4} fill="#26272e" stroke="#5f626d" strokeWidth={0.7} />
        <rect x={p[0] - 5} y={p[1] + 7} width={10} height={6} rx={1.4} fill="#26272e" stroke="#5f626d" strokeWidth={0.7} />
        <line x1={p[0] - 4} y1={p[1] - 10} x2={p[0] + 4} y2={p[1] - 10} stroke="#3e4049" strokeWidth={0.5} />
        <line x1={p[0] - 4} y1={p[1] + 10} x2={p[0] + 4} y2={p[1] + 10} stroke="#3e4049" strokeWidth={0.5} />
      </g>
    );
  }
  return (
    <g filter="url(#att-ombra)">
      <polygon points={esagono(p[0], p[1], 7.4)} fill="#1f2026" stroke="#62656f" strokeWidth={0.9} />
      <polygon points={esagono(p[0], p[1], 5.2)} fill="#2b2c34" />
      <circle cx={p[0]} cy={p[1]} r={1.9} fill="#b8bbc6" />
    </g>
  );
};

/** Maniglia a D del cavo. */
export const Maniglia = ({ p }: { p: P }) => (
  <g>
    <path d={`M${p[0] - 4},${p[1] - 4}Q${p[0]},${p[1] - 9} ${p[0] + 4},${p[1] - 4}`} fill="none" stroke="#3a3c45" strokeWidth={1.6} />
    <rect x={p[0] - 4.4} y={p[1] - 2} width={8.8} height={3.6} rx={1.8} fill="#1d1e23" stroke="#60636e" strokeWidth={0.6} />
  </g>
);

/** Corda del tricipite: due capi con i pomelli. */
export const Corda = ({ p }: { p: P }) => (
  <g strokeLinecap="round">
    <path d={`M${p[0]},${p[1] - 6}L${p[0] - 3.4},${p[1] + 6}M${p[0]},${p[1] - 6}L${p[0] + 3.4},${p[1] + 6}`} stroke="#16171b" strokeWidth={3} fill="none" />
    <path d={`M${p[0]},${p[1] - 6}L${p[0] - 3.4},${p[1] + 6}M${p[0]},${p[1] - 6}L${p[0] + 3.4},${p[1] + 6}`} stroke="#3b3d46" strokeWidth={1.6} strokeDasharray="1 0.8" fill="none" />
    <circle cx={p[0] - 3.6} cy={p[1] + 7} r={2} fill="#111215" />
    <circle cx={p[0] + 3.6} cy={p[1] + 7} r={2} fill="#111215" />
  </g>
);

/** Barra (lat machine, push down) vista di lato con impugnature. */
export const Barra = ({ p, lunga = 18 }: { p: P; lunga?: number }) => (
  <g>
    <rect x={p[0] - lunga / 2} y={p[1] - 1.8} width={lunga} height={3.6} rx={1.8} fill="#7d808c" stroke="#2a2b31" strokeWidth={0.6} />
    <rect x={p[0] - lunga / 2} y={p[1] - 2.2} width={lunga * 0.22} height={4.4} rx={2} fill="#1c1d22" />
    <rect x={p[0] + lunga * 0.28} y={p[1] - 2.2} width={lunga * 0.22} height={4.4} rx={2} fill="#1c1d22" />
  </g>
);

// ── Imbottiture che si adattano al corpo ──
const lungo = (s: Scheletro, da: number, k: number): P => somma(s.anca, s.dirBusto, da + k * 0);

/** Schienale lungo la schiena (da/fino in unità lungo il busto, 0 = anca, 50 = spalle). */
export function Schienale({ s, da = -6, fino = 56, gambe = true }: { s: Scheletro; da?: number; fino?: number; gambe?: boolean }) {
  const n = rot90(s.dirBusto);
  const a = somma(somma(s.anca, s.dirBusto, da), n, -16.5);
  const b = somma(somma(lungo(s, fino, 0), [0, 0]), n, -16.5);
  return (
    <g>
      {gambe && <Linea a={somma(a, s.dirBusto, 14)} b={[somma(a, s.dirBusto, 14)[0], 184]} w={3.2} />}
      <Linea a={a} b={b} w={7.5} />
    </g>
  );
}
/** Imbottitura sul petto (rematore con petto in appoggio). */
export function Pettorale({ s, da = 14, fino = 46 }: { s: Scheletro; da?: number; fino?: number }) {
  const n = rot90(s.dirBusto);
  const a = somma(somma(s.anca, s.dirBusto, da), n, 16.5);
  const b = somma(somma(s.anca, s.dirBusto, fino), n, 16.5);
  return <g><Linea a={somma(a, s.dirBusto, 4)} b={[somma(a, s.dirBusto, 4)[0] + 6, 184]} w={3.2} /><Linea a={a} b={b} w={7.5} /></g>;
}
/** Seduta sotto il bacino. */
export function Seduta({ s, avanti = 30, dietro = 16 }: { s: Scheletro; avanti?: number; dietro?: number }) {
  const y = s.anca[1] + 13.5;
  return (
    <g>
      <Linea a={[s.anca[0] + 4, y]} b={[s.anca[0] + 4, 184]} w={3.4} />
      <Linea a={[s.anca[0] - 16, 184]} b={[s.anca[0] + 22, 184]} w={3} />
      <Linea a={[s.anca[0] - dietro, y]} b={[s.anca[0] + avanti, y]} w={7.5} />
    </g>
  );
}

// ═══════════════ Disegno completo ═══════════════
export function DefsAttrezzi() {
  return (
    <defs>
      <filter id="att-ombra" x="-50%" y="-50%" width="200%" height="200%">
        <feDropShadow dx="0" dy="1" stdDeviation="0.8" floodColor="#000" floodOpacity="0.6" />
      </filter>
      <radialGradient id="att-luce" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.09" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="att-pavimento" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#24252c" />
        <stop offset="1" stopColor="#0e0e11" />
      </linearGradient>
    </defs>
  );
}

export function DisegnoOmino({ def, t, glow }: { def: Esecuzione; t: number; glow: string }) {
  const posa = interpola(def.A, def.B, t, !def.lineare);
  const fronte = def.vista === 'fronte';
  const s = fronte ? scheletroFronte(posa) : scheletroProfilo(posa);
  const forza = def.statico ? 0.75 : 0.35 + 0.65 * t;
  const ombraX = (s.caviglia[0] + s.caviglia2[0]) / 2;
  const ev = { primari: def.primari, secondari: def.secondari ?? [], forza };

  return (
    <g>
      {def.pavimento !== false && (
        <>
          <ellipse cx={100} cy={120} rx={95} ry={80} fill="url(#att-luce)" />
          <rect x={0} y={184} width={200} height={16} fill="url(#att-pavimento)" />
          <line x1={0} y1={184} x2={200} y2={184} stroke="#3a3b44" strokeWidth={0.8} />
          <ellipse cx={ombraX} cy={186} rx={38} ry={3.2} fill="#000" opacity={0.5} />
        </>
      )}
      {def.dietro?.(s, t)}
      <g style={{ ['--forza' as string]: forza }}>
        {fronte
          ? <FiguraFronte id={glow} s={s} ev={ev} angBusto={posa.busto} centro={posa.anca} />
          : <FiguraProfilo id={glow} s={s} ev={ev} angBusto={posa.busto} angTesta={posa.testa ?? 0} />}
      </g>
      {def.davanti?.(s, t)}
      {!fronte && <g style={{ ['--forza' as string]: forza }}><RaggiX id={glow} s={s} ev={ev} angBusto={posa.busto} /></g>}
    </g>
  );
}

const DURATE = { su: 1100, fermo1: 350, giu: 1700, fermo2: 450 };
const CICLO = DURATE.su + DURATE.fermo1 + DURATE.giu + DURATE.fermo2;

/** Posizione nel ciclo (0..1 = posa A..B) e fase corrente. */
function avanzamento(ms: number): { t: number; fase: 0 | 1; ciclo: number } {
  const x = ms % CICLO;
  const ciclo = x / CICLO;
  if (x < DURATE.su) return { t: morbido(x / DURATE.su), fase: 0, ciclo };
  if (x < DURATE.su + DURATE.fermo1) return { t: 1, fase: 0, ciclo };
  if (x < DURATE.su + DURATE.fermo1 + DURATE.giu) return { t: 1 - morbido((x - DURATE.su - DURATE.fermo1) / DURATE.giu), fase: 1, ciclo };
  return { t: 0, fase: 1, ciclo };
}

/** Omino animato che ripete l'esercizio all'infinito. */
export function Omino({ def, piccolo, fermo, inquadra }: { def: Esecuzione; piccolo?: boolean; fermo?: boolean; inquadra?: string }) {
  const id = useId().replace(/:/g, '');
  const [ms, setMs] = useState(0);
  const rif = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (fermo) return;
    let raf = 0;
    let visibile = true;
    const inizio = performance.now();
    const giro = (ora: number) => {
      if (visibile && document.visibilityState === 'visible') setMs(ora - inizio);
      raf = requestAnimationFrame(giro);
    };
    raf = requestAnimationFrame(giro);
    const io = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; });
    if (rif.current) io.observe(rif.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [fermo]);

  const { t, fase, ciclo } = def.statico ? { t: 0.5 + Math.sin(ms / 700) * 0.5, fase: 0 as const, ciclo: 0 } : avanzamento(ms);
  const tt = fermo ? 1 : t;
  return (
    <figure className={`omino${piccolo ? ' piccolo' : ''}`}>
      <svg ref={rif} viewBox={inquadra ?? '0 0 200 200'} role="img" aria-label="Esecuzione animata">
        <DefsAttrezzi />
        <DefsFigura id={id} />
        <DisegnoOmino def={def} t={tt} glow={id} />
      </svg>
      {!piccolo && !def.statico && def.fasi && (
        <figcaption className="fase-barra">
          <span className={`fase fase-${fase}`}>{def.fasi[fase]}</span>
          <span className="tempo"><i style={{ width: `${ciclo * 100}%` }} /></span>
          <span className="tempo-etichetta">1 s su · 2 s giù</span>
        </figcaption>
      )}
    </figure>
  );
}
