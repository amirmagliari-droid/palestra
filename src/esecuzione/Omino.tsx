import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { interpola, morbido, scheletroFronte, scheletroProfilo, type P, type Posa, type Scheletro } from './motore';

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
}

// ── Attrezzi ──
const FERRO = '#8e8e9a';
const SCURO = '#3b3b45';
const PANCA = '#4b4b57';

export const Linea = ({ a, b, w = 4, c = PANCA, o = 1 }: { a: P; b: P; w?: number; c?: string; o?: number }) => (
  <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" opacity={o} />
);
export const Cavo = ({ da, a }: { da: P; a: P }) => (
  <g>
    <line x1={da[0]} y1={da[1]} x2={a[0]} y2={a[1]} stroke="#b9b9c4" strokeWidth={1.2} opacity={0.8} />
    <circle cx={da[0]} cy={da[1]} r={4.5} fill={SCURO} stroke={FERRO} strokeWidth={1.5} />
  </g>
);
export const Disco = ({ p, r = 12 }: { p: P; r?: number }) => (
  <g>
    <circle cx={p[0]} cy={p[1]} r={r} fill={SCURO} stroke={FERRO} strokeWidth={1.6} />
    <circle cx={p[0]} cy={p[1]} r={r * 0.32} fill={FERRO} />
  </g>
);
export const Manubrio = ({ p, verticale }: { p: P; verticale?: boolean }) => verticale ? (
  <g>
    <rect x={p[0] - 1.5} y={p[1] - 7} width={3} height={14} rx={1.5} fill={FERRO} />
    <rect x={p[0] - 4.5} y={p[1] - 10} width={9} height={5} rx={2} fill={SCURO} stroke={FERRO} strokeWidth={1} />
    <rect x={p[0] - 4.5} y={p[1] + 5} width={9} height={5} rx={2} fill={SCURO} stroke={FERRO} strokeWidth={1} />
  </g>
) : (
  <g>
    <circle cx={p[0]} cy={p[1]} r={6.5} fill={SCURO} stroke={FERRO} strokeWidth={1.4} />
    <circle cx={p[0]} cy={p[1]} r={2.2} fill={FERRO} />
  </g>
);
export const Maniglia = ({ p }: { p: P }) => <rect x={p[0] - 3} y={p[1] - 3} width={6} height={6} rx={2} fill={FERRO} />;

// ── Muscoli ──
const ROSSO = '#ff2d46';
const rot90 = (d: P): P => [-d[1], d[0]];
const norma = (a: P, b: P): P => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

function fascia(a: P, b: P, da: number, fino: number, lato: number, scost: number, w: number, k: string) {
  const d = norma(a, b);
  const n = rot90(d);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const p1: P = [a[0] + d[0] * l * da + n[0] * scost * lato, a[1] + d[1] * l * da + n[1] * scost * lato];
  const p2: P = [a[0] + d[0] * l * fino + n[0] * scost * lato, a[1] + d[1] * l * fino + n[1] * scost * lato];
  return <line key={k} x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} strokeWidth={w} strokeLinecap="round" />;
}
const cerchio = (p: P, r: number, k: string) => <circle key={k} cx={p[0]} cy={p[1]} r={r} />;

function muscoliProfilo(s: Scheletro, m: Muscolo): ReactNode[] {
  const nb = rot90(s.dirBusto);
  switch (m) {
    case 'petto': return [fascia(s.anca, s.spalla, 0.58, 0.9, 1, 5.5, 10, m)];
    case 'pettoAlto': return [fascia(s.anca, s.spalla, 0.72, 0.94, 1, 5.5, 10, m)];
    case 'pettoBasso': return [fascia(s.anca, s.spalla, 0.52, 0.8, 1, 5.5, 10, m)];
    case 'addome': return [fascia(s.anca, s.spalla, 0.1, 0.5, 1, 4.5, 8, m)];
    case 'dorsali': return [fascia(s.anca, s.spalla, 0.36, 0.86, -1, 5.5, 11, m)];
    case 'trapezio': return [fascia(s.anca, s.spalla, 0.78, 1.0, -1, 4, 8, m)];
    case 'lombari': return [fascia(s.anca, s.spalla, 0.04, 0.38, -1, 4.5, 8, m)];
    case 'spalle': return [cerchio([s.spalla[0] + nb[0] * 2, s.spalla[1] + nb[1] * 2], 7, m)];
    case 'spalleLaterali': return [cerchio(s.spalla, 7.5, m)];
    case 'spallePost': return [cerchio([s.spalla[0] - nb[0] * 3, s.spalla[1] - nb[1] * 3], 6.5, m)];
    case 'bicipiti': return [fascia(s.spalla, s.gomito, 0.2, 0.86, -1, 3, 6.5, m)];
    case 'tricipiti': return [fascia(s.spalla, s.gomito, 0.16, 0.86, 1, 3, 7, m)];
    case 'avambracci': return [fascia(s.gomito, s.polso, 0.1, 0.62, -1, 1.5, 5.5, m)];
    case 'quadricipiti': return [fascia(s.anca, s.ginocchio, 0.12, 0.88, -1, 4, 9, m)];
    case 'femorali': return [fascia(s.anca, s.ginocchio, 0.14, 0.86, 1, 4, 8, m)];
    case 'glutei': return [cerchio([s.anca[0] - nb[0] * 5, s.anca[1] - nb[1] * 5], 8.5, m)];
    case 'polpacci': return [fascia(s.ginocchio, s.caviglia, 0.06, 0.52, 1, 3.5, 7.5, m)];
  }
}

function muscoliFronte(s: Scheletro, m: Muscolo): ReactNode[] {
  const cx = (s.spalla[0] + s.spalla2[0]) / 2;
  const sy = s.spalla[1];
  switch (m) {
    case 'petto': case 'pettoAlto': case 'pettoBasso': {
      const y = m === 'pettoAlto' ? sy + 6 : m === 'pettoBasso' ? sy + 12 : sy + 9;
      return [
        <line key="p1" x1={cx + 3} y1={y} x2={cx + 10} y2={y - 1} strokeWidth={10} strokeLinecap="round" />,
        <line key="p2" x1={cx - 3} y1={y} x2={cx - 10} y2={y - 1} strokeWidth={10} strokeLinecap="round" />,
      ];
    }
    case 'spalle': case 'spalleLaterali': case 'spallePost': return [cerchio(s.spalla, 7.5, 'd1'), cerchio(s.spalla2, 7.5, 'd2')];
    case 'dorsali': return [
      <line key="l1" x1={cx + 12} y1={sy + 10} x2={cx + 8} y2={sy + 32} strokeWidth={7} strokeLinecap="round" />,
      <line key="l2" x1={cx - 12} y1={sy + 10} x2={cx - 8} y2={sy + 32} strokeWidth={7} strokeLinecap="round" />,
    ];
    case 'trapezio': return [
      <line key="t1" x1={s.baseCollo[0]} y1={s.baseCollo[1] + 2} x2={s.spalla[0] - 3} y2={sy - 2} strokeWidth={5} strokeLinecap="round" />,
      <line key="t2" x1={s.baseCollo[0]} y1={s.baseCollo[1] + 2} x2={s.spalla2[0] + 3} y2={sy - 2} strokeWidth={5} strokeLinecap="round" />,
    ];
    case 'addome': return [<line key="a" x1={cx} y1={sy + 22} x2={cx} y2={s.anca[1] - 6} strokeWidth={10} strokeLinecap="round" />];
    case 'bicipiti': case 'tricipiti': return [fascia(s.spalla, s.gomito, 0.2, 0.85, 1, 0, 6, 'b1'), fascia(s.spalla2, s.gomito2, 0.2, 0.85, 1, 0, 6, 'b2')];
    case 'avambracci': return [fascia(s.gomito, s.polso, 0.1, 0.6, 1, 0, 5, 'f1'), fascia(s.gomito2, s.polso2, 0.1, 0.6, 1, 0, 5, 'f2')];
    case 'quadricipiti': case 'femorali': return [fascia(s.anca, s.ginocchio, 0.15, 0.85, 1, 0, 8, 'q1'), fascia(s.anca2, s.ginocchio2, 0.15, 0.85, 1, 0, 8, 'q2')];
    case 'glutei': return [cerchio(s.anca, 7, 'g1'), cerchio(s.anca2, 7, 'g2')];
    case 'polpacci': return [fascia(s.ginocchio, s.caviglia, 0.1, 0.5, 1, 0, 6, 'c1'), fascia(s.ginocchio2, s.caviglia2, 0.1, 0.5, 1, 0, 6, 'c2')];
    case 'lombari': return [];
  }
}

const BRACCIO: Muscolo[] = ['bicipiti', 'tricipiti', 'avambracci'];

// ── Corpo ──
const CORPO = '#ececf1';
const LONTANO = '#74747f';

function Arto({ a, b, c, w, colore }: { a: P; b: P; c?: P; w: number; colore: string }) {
  const d = c ? `M${a[0]},${a[1]}L${b[0]},${b[1]}L${c[0]},${c[1]}` : `M${a[0]},${a[1]}L${b[0]},${b[1]}`;
  return <path d={d} fill="none" stroke={colore} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
}

export function DisegnoOmino({ def, t, glow }: { def: Esecuzione; t: number; glow: string }) {
  const posa = interpola(def.A, def.B, t, !def.lineare);
  const fronte = def.vista === 'fronte';
  const s = fronte ? scheletroFronte(posa) : scheletroProfilo(posa);
  const muscoli = (lista: Muscolo[] | undefined) => (lista ?? []).flatMap((m) => (fronte ? muscoliFronte(s, m) : muscoliProfilo(s, m)));
  const forza = def.statico ? 0.75 : 0.35 + 0.65 * t;
  const ombraX = (s.caviglia[0] + s.caviglia2[0]) / 2;

  return (
    <g>
      {def.pavimento !== false && (
        <>
          <line x1={8} y1={184} x2={192} y2={184} stroke="#2c2c34" strokeWidth={2} />
          <ellipse cx={ombraX} cy={186} rx={34} ry={3.5} fill="#000" opacity={0.35} />
        </>
      )}
      {def.dietro?.(s, t)}
      {fronte ? (
        <>
          <Arto a={s.anca2} b={s.ginocchio2} c={s.caviglia2} w={9} colore={CORPO} />
          <Arto a={s.anca} b={s.ginocchio} c={s.caviglia} w={9} colore={CORPO} />
          <Arto a={s.caviglia} b={s.punta} w={5} colore={CORPO} />
          <Arto a={s.caviglia2} b={s.punta2} w={5} colore={CORPO} />
          <path d={`M${s.spalla2[0] - 2},${s.spalla2[1] - 1}L${s.spalla[0] + 2},${s.spalla[1] - 1}L${s.anca[0] + 3},${s.anca[1]}L${s.anca2[0] - 3},${s.anca2[1]}Z`}
            fill={CORPO} stroke={CORPO} strokeWidth={8} strokeLinejoin="round" />
          <Arto a={s.spalla} b={s.gomito} c={s.polso} w={8} colore={CORPO} />
          <Arto a={s.spalla2} b={s.gomito2} c={s.polso2} w={8} colore={CORPO} />
        </>
      ) : (
        <>
          <Arto a={s.anca2} b={s.ginocchio2} c={s.caviglia2} w={9} colore={LONTANO} />
          <Arto a={s.caviglia2} b={s.punta2} w={5} colore={LONTANO} />
          <Arto a={s.spalla2} b={s.gomito2} c={s.polso2} w={7.5} colore={LONTANO} />
          <Arto a={s.anca} b={s.spalla} w={15} colore={CORPO} />
          <Arto a={s.anca} b={s.ginocchio} c={s.caviglia} w={10} colore={CORPO} />
          <Arto a={s.caviglia} b={s.punta} w={5.5} colore={CORPO} />
        </>
      )}
      <Arto a={s.spalla} b={s.baseCollo} w={6} colore={CORPO} />
      <circle cx={s.testa[0]} cy={s.testa[1]} r={8.5} fill={CORPO} />

      <g stroke={ROSSO} fill={ROSSO} opacity={0.42 * forza}>{muscoli(def.secondari)}</g>
      <g stroke={ROSSO} fill={ROSSO} opacity={0.55 + 0.45 * forza} filter={`url(#${glow})`}>{muscoli(def.primari)}</g>

      {!fronte && <Arto a={s.spalla} b={s.gomito} c={s.polso} w={8.5} colore={CORPO} />}
      {!fronte && (
        <>
          <g stroke={ROSSO} fill={ROSSO} opacity={0.42 * forza}>
            {(def.secondari ?? []).filter((m) => BRACCIO.includes(m)).flatMap((m) => muscoliProfilo(s, m))}
          </g>
          <g stroke={ROSSO} fill={ROSSO} opacity={0.55 + 0.45 * forza} filter={`url(#${glow})`}>
            {def.primari.filter((m) => BRACCIO.includes(m)).flatMap((m) => muscoliProfilo(s, m))}
          </g>
        </>
      )}
      {def.davanti?.(s, t)}
    </g>
  );
}

const DURATE = { su: 1100, fermo1: 350, giu: 1700, fermo2: 450 };
const CICLO = DURATE.su + DURATE.fermo1 + DURATE.giu + DURATE.fermo2;

/** Posizione nel ciclo (0..1 = posa A..B) e fase corrente. */
function avanzamento(ms: number): { t: number; fase: 0 | 1 } {
  const x = ms % CICLO;
  if (x < DURATE.su) return { t: morbido(x / DURATE.su), fase: 0 };
  if (x < DURATE.su + DURATE.fermo1) return { t: 1, fase: 0 };
  if (x < DURATE.su + DURATE.fermo1 + DURATE.giu) return { t: 1 - morbido((x - DURATE.su - DURATE.fermo1) / DURATE.giu), fase: 1 };
  return { t: 0, fase: 1 };
}

/** Omino animato che ripete l'esercizio all'infinito. */
export function Omino({ def, piccolo, fermo }: { def: Esecuzione; piccolo?: boolean; fermo?: boolean }) {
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

  const { t, fase } = def.statico ? { t: 0.5 + Math.sin(ms / 700) * 0.5, fase: 0 as const } : avanzamento(ms);
  const tt = fermo ? 1 : t;
  return (
    <figure className={`omino${piccolo ? ' piccolo' : ''}`}>
      <svg ref={rif} viewBox="0 0 200 200" role="img" aria-label="Esecuzione animata">
        <defs>
          <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <DisegnoOmino def={def} t={tt} glow={id} />
      </svg>
      {!piccolo && !def.statico && def.fasi && (
        <figcaption className={`fase fase-${fase}`}>{def.fasi[fase]}</figcaption>
      )}
    </figure>
  );
}
