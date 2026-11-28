// Figura anatomica dettagliata: ogni parte del corpo è disegnata nel suo sistema di riferimento locale
// (x lungo l'osso, y di lato) e poi ruotata sullo scheletro. Le forme si calcolano una volta sola:
// a ogni fotogramma cambiano solo le trasformazioni, quindi l'animazione resta fluida.
import type { ReactNode } from 'react';
import type { P, Scheletro } from './motore';
import type { Muscolo } from './Omino';

/** Curva morbida chiusa che passa per tutti i punti (Catmull-Rom → Bézier). */
function curva(p: [number, number][], chiusa = true, k = 1): string {
  const n = p.length;
  const f = (v: number) => Math.round(v * 100) / 100;
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const ultimo = chiusa ? n : n - 1;
  for (let i = 0; i < ultimo; i++) {
    const p0 = p[chiusa ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[chiusa ? (i + 1) % n : i + 1];
    const p3 = p[chiusa ? (i + 2) % n : Math.min(n - 1, i + 2)];
    const c1 = [p1[0] + ((p2[0] - p0[0]) * k) / 6, p1[1] + ((p2[1] - p0[1]) * k) / 6];
    const c2 = [p2[0] - ((p3[0] - p1[0]) * k) / 6, p2[1] - ((p3[1] - p1[1]) * k) / 6];
    d += `C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return chiusa ? `${d}Z` : d;
}
const specchia = (p: [number, number][]) => p.map(([x, y]) => [x, -y] as [number, number]).reverse();
const simmetrica = (lato: [number, number][]) => [...lato, ...specchia(lato)];

// ═══════════════ Profilo (vista di lato, la figura guarda a destra) ═══════════════
// Busto: x dall'anca (0) alla spalla (50); y positivo = davanti.
const BUSTO = curva([
  [-7, 1], [-5.4, -6.4], [-0.6, -11.6], [6, -11.4], [11.6, -8.4], [18, -7.9], [26, -9.6], [35, -11.8], [43.6, -10.6], [50, -7.2], [54, -3.6],
  [53.6, 3], [50.4, 7.2], [46, 10.6], [41, 12], [36, 11.8], [33.2, 11], [31.2, 8.4], [28.6, 7.8], [24, 7.6], [16, 7.6], [8, 7.6], [2.4, 7], [-3.4, 5],
]);
const COLLO = curva([[-1, -4.6], [4, -4.4], [9, -3.2], [9, 3.6], [4, 4.6], [-1, 5.2]]);
const TESTA = curva([
  [6.5, -4.2], [10, -8.6], [16, -9.8], [22, -8.2], [25.5, -3.6], [26, 2.2], [23.6, 6.4], [20.4, 7.2], [18.8, 7.4], [17, 9.8],
  [15.3, 9.2], [14.2, 8.3], [13, 8.6], [11.6, 7.6], [10, 7.8], [8.2, 7.2], [6.4, 4.6], [5.6, 1],
]);
const CAPELLI = curva([[12.4, -9.3], [17, -10.5], [22.4, -9], [26, -4.8], [26.9, 0.6], [25.7, 3.6], [23.8, 3], [22.8, -0.2], [19.8, -2], [17.2, -2.9], [14.4, -4.4], [12.6, -6.6]]);
const ORECCHIO = curva([[13.2, -2.6], [16.6, -2.8], [17.4, -0.6], [15.8, 1.4], [13.4, 1]]);
const OMERO = curva([
  [-4.5, -4], [-1, -8], [5, -8.2], [10, -6.4], [16, -6.8], [22, -5.2], [27.4, -4], [29.4, -0.6], [28.4, 3.8], [22, 5.4],
  [14, 6.9], [7, 7.6], [0.5, 7.6], [-4, 4.6],
]);
const AVAMBRACCIO = curva([
  [-1.8, -4.2], [5, -5.3], [12, -4.6], [20, -3.2], [26.4, -2.6], [26.4, 2.6], [19, 3], [10, 4.3], [2, 4.6], [-2.4, 3],
]);
const MANO = curva([[24.5, -3], [29.5, -3.9], [33.2, -2.6], [34.2, 0.6], [32.6, 3.4], [27, 3.4], [24.4, 2.4]]);
const FEMORE = curva([
  [-3.5, -8], [6, -8.4], [14, -8.8], [24, -7.4], [32, -5.8], [37.6, -5.2], [40.2, -2.4], [39.4, 3], [34, 4.4], [26, 6],
  [16, 7.4], [6, 8.4], [-2, 8.8], [-5, 1],
]);
const TIBIA = curva([
  [-1.6, -4.8], [8, -4.1], [20, -3.3], [31, -2.6], [36.6, -2.6], [37, 2.6], [31, 3.1], [23, 4.6], [15, 7], [8, 7.2], [2.4, 5.8], [-1.6, 4.6],
]);
const SCARPA = curva([[-4.4, -2.4], [3, -3.4], [8.6, -2.2], [13, 0], [13.6, 2.6], [8, 3.6], [-1, 3.6], [-5, 2.6]]);
const SUOLA = curva([[-5, 2.2], [8, 3.2], [13.6, 2.4], [13.8, 4.2], [8, 4.9], [-1, 4.9], [-5.2, 4]]);

// Muscoli del profilo, nel riferimento della parte del corpo.
type Parte = 'busto' | 'omero' | 'avambraccio' | 'femore' | 'tibia';
const M_PROFILO: Record<Muscolo, { parte: Parte; d: string; linee?: string }[]> = {
  petto: [{ parte: 'busto', d: curva([[50.5, 6.8], [46, 10.4], [41, 11.8], [36, 11.6], [33, 10.6], [31.4, 8.4], [35, 4.6], [43, 3.4]]) }],
  pettoAlto: [{ parte: 'busto', d: curva([[50.5, 6.8], [46.4, 10.2], [41.6, 11.6], [39, 8], [43, 3.6]]) }],
  pettoBasso: [{ parte: 'busto', d: curva([[41.6, 11.8], [36, 11.6], [33, 10.6], [31.4, 8.4], [35, 5], [39.4, 7.6]]) }],
  addome: [{ parte: 'busto', d: curva([[28.6, 8.2], [20, 7.4], [12, 7.4], [4, 6.8], [3.6, 3.6], [12, 4], [21, 4], [28, 4.6]]), linee: 'M22,4L22,7.4M15.5,4L15.5,7.4M9,3.8L9,7.4' }],
  dorsali: [{ parte: 'busto', d: curva([[42.6, -11], [35, -11.8], [26.6, -9.8], [19.6, -8], [21.6, -5.4], [30, -6], [38, -7.2]]) }],
  trapezio: [{ parte: 'busto', d: curva([[53.6, -3.8], [50, -7.4], [44, -10.6], [40, -9.8], [42.4, -6.4], [49, -2.8]]) }],
  lombari: [{ parte: 'busto', d: curva([[18.6, -7.8], [12, -8.4], [6, -10.6], [5, -7.6], [12, -5.8], [18.4, -5.4]]) }],
  glutei: [{ parte: 'busto', d: curva([[-5.4, -6], [-0.6, -11.4], [6, -11.2], [10, -8.2], [6, -4.4], [-1.6, -2.6]]) }],
  spalle: [{ parte: 'omero', d: curva([[-4, -4.2], [-0.6, -8], [5, -8], [10, -5.6], [9, -1.6], [2, -1.6]]) }],
  spalleLaterali: [{ parte: 'omero', d: curva([[-4.4, -2.6], [-0.6, -7.8], [5.6, -7.8], [11, -3], [10.4, 3], [5, 6.4], [-1.6, 5.6], [-4.4, 2.4]]) }],
  spallePost: [{ parte: 'omero', d: curva([[-3.4, 3.4], [1.6, 7.4], [8, 7.2], [10.6, 3], [6, 1]]) }],
  bicipiti: [{ parte: 'omero', d: curva([[8, -5.6], [14, -6.8], [20, -6], [25, -4.6], [26.6, -3.2], [20, -2.4], [12, -2.6]]) }],
  tricipiti: [{ parte: 'omero', d: curva([[3, 7.2], [11, 7.2], [18.6, 6], [25.4, 4.6], [23, 2.6], [13, 3.6], [4.4, 4.2]]) }],
  avambracci: [{ parte: 'avambraccio', d: curva([[0.6, -4.4], [7, -5.2], [14, -4.2], [19, -2.8], [12.4, -1.2], [4, -1.4]]) }],
  quadricipiti: [{ parte: 'femore', d: curva([[1.4, -7.9], [12, -8.8], [23, -7.5], [31, -6], [36.8, -4.8], [33, -3], [22, -3.8], [10, -4.5], [2.4, -4.7]]), linee: 'M6,-6Q20,-5.4 33,-4.2' }],
  femorali: [{ parte: 'femore', d: curva([[3, 8.3], [14, 7.4], [25, 6], [34, 4.2], [31, 2.4], [20, 3.2], [9, 4.1], [3, 4.5]]) }],
  polpacci: [{ parte: 'tibia', d: curva([[2.6, 5.6], [9, 7.2], [15.6, 6.8], [23, 4.6], [18.6, 2.2], [10, 2.4], [3.6, 2.8]]), linee: 'M5,4.6Q12,5 19,3.6' }],
};

// Linee di definizione (muscoli non allenati): danno volume alla figura.
const DEF_BUSTO = 'M31.4,8.4Q37,6.4 46,8.8M22,4.4L22,7.4M15.5,4.4L15.5,7.4M27,-9.4Q30,-6.6 40,-7.4M6,-10Q10,-7.6 17,-7.6M44,-6Q48,-3 52,-2.6';
const DEF_OMERO = 'M10,-5Q11,-1 10.6,3.4M14,-2.8Q20,-2.4 26,-3.4';
const DEF_FEMORE = 'M6,-5.8Q20,-5.2 34,-3.8M10,4.3Q22,3.2 33,2.9M30,-6Q33,-3 37,-4';
const DEF_TIBIA = 'M6,4.6Q14,4.4 20,3';

// ═══════════════ Vista di fronte ═══════════════
const F_BUSTO = curva(simmetrica([[-5, 13.6], [4, 14.2], [14, 11.8], [23, 12.6], [32, 14.8], [40, 15.8], [46.6, 16], [51, 13.2], [53.4, 6]]));
const F_TESTA = curva([[0, 0], [3, 6.6], [9, 8.6], [16, 8.2], [21, 5.6], [22.6, 0], [21, -5.6], [16, -8.2], [9, -8.6], [3, -6.6]]);
const F_CAPELLI = curva([[13, -8.6], [19, -6.6], [22.8, 0], [19, 6.6], [13, 8.6], [16.4, 4], [17.4, 0], [16.4, -4]]);
const F_OMERO = curva(simmetrica([[-4, 6.8], [5, 7.6], [14, 6], [22, 4.8], [28.6, 3.8]]));
const F_AVAMBRACCIO = curva(simmetrica([[-1.6, 4.6], [6, 5.2], [16, 3.8], [26.4, 2.6]]));
const F_MANO = curva([[25, -3], [30, -3.4], [33.4, -1], [33.4, 2], [29.6, 3.6], [25, 3]]);
const F_FEMORE = curva(simmetrica([[-3, 7], [8, 7.6], [20, 6.6], [32, 5.2], [39.6, 4.2]]));
const F_TIBIA = curva(simmetrica([[-1.4, 4.4], [9, 5.3], [20, 3.9], [36.6, 2.4]]));
const M_FRONTE: Partial<Record<Muscolo, { parte: 'busto' | 'omero' | 'femore'; d: string; linee?: string; doppio?: boolean }[]>> = {
  petto: [{ parte: 'busto', d: curva([[50.2, 1.2], [49.4, 9], [47, 15], [41.6, 15.4], [36.2, 12.8], [33, 7.6], [32.8, 1.2], [42, 0.6]]), doppio: true }],
  pettoAlto: [{ parte: 'busto', d: curva([[50.2, 1.2], [49.4, 9], [47, 15], [43.4, 14.6], [41.6, 8], [42.4, 0.8]]), doppio: true }],
  pettoBasso: [{ parte: 'busto', d: curva([[44, 15.2], [41.6, 15.4], [36.2, 12.8], [33, 7.6], [32.8, 1.2], [38.8, 1.6], [41.2, 8.4]]), doppio: true }],
  addome: [{ parte: 'busto', d: curva([[30.6, -5.2], [30.6, 5.2], [5.6, 4.6], [5.6, -4.6]]), linee: 'M30,0L6,0M24,-5L24,5M17.6,-5L17.6,5M11.4,-4.8L11.4,4.8' }],
  dorsali: [{ parte: 'busto', d: curva([[39.6, 15.4], [31.4, 14.2], [24, 11.6], [27, 9], [34.6, 11.6]]), doppio: true }],
  trapezio: [{ parte: 'busto', d: curva([[53.4, 5.6], [51.4, 12.4], [48.4, 8.6], [50, 5]]), doppio: true }],
  spalleLaterali: [{ parte: 'omero', d: curva([[-3.6, -6], [2.6, -7], [9.4, -4.4], [9.6, 4.4], [2.6, 7], [-3.6, 6]]) }],
  spalle: [{ parte: 'omero', d: curva([[-3.6, -6], [2.6, -7], [9.4, -4.4], [9.6, 4.4], [2.6, 7], [-3.6, 6]]) }],
  spallePost: [{ parte: 'omero', d: curva([[-3.6, -6], [2.6, -7], [9.4, -4.4], [9.6, 4.4], [2.6, 7], [-3.6, 6]]) }],
  bicipiti: [{ parte: 'omero', d: curva([[9, -4.4], [18, -4.2], [25.6, -2.4], [25.6, 2.4], [18, 4.2], [9, 4.4]]) }],
  tricipiti: [{ parte: 'omero', d: curva([[6, 4.6], [16, 5.6], [24, 4], [20, 2.6], [10, 2.6]]) }],
  quadricipiti: [{ parte: 'femore', d: curva([[2, -6.4], [14, -7], [28, -4.8], [37, -2.8], [36, 2.8], [28, 4.8], [14, 6.8], [2, 6.2]]), linee: 'M4,0Q20,1 34,-1' }],
};
const F_DEF_BUSTO = 'M47.6,0Q41,2 33.6,1.6M30,0L6,0M24,-4.6L24,4.6M17.6,-4.6L17.6,4.6M11.4,-4.4L11.4,4.4M46,13Q40,15.6 34,13M46,-13Q40,-15.6 34,-13';

// ═══════════════ Disegno ═══════════════
export interface Evidenza { primari: Muscolo[]; secondari: Muscolo[]; forza: number }

const gradi = (a: P, b: P) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const posa = (a: P, ang: number) => `translate(${a[0].toFixed(2)} ${a[1].toFixed(2)}) rotate(${ang.toFixed(2)})`;
/** Come posa, ma allunga o accorcia la parte lungo l'osso (scorcio prospettico). */
const osso = (a: P, b: P, lunghezza: number) => {
  const k = Math.hypot(b[0] - a[0], b[1] - a[1]) / lunghezza;
  return `${posa(a, gradi(a, b))}${Math.abs(k - 1) > 0.01 ? ` scale(${k.toFixed(3)} 1)` : ''}`;
};

/** Definizioni condivise: pelle, fibre muscolari, bagliore. */
export function DefsFigura({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-pelle`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e4e7ee" />
        <stop offset="0.28" stopColor="#c3c7d1" />
        <stop offset="0.7" stopColor="#8d92a0" />
        <stop offset="1" stopColor="#5b606d" />
      </linearGradient>
      <linearGradient id={`${id}-pelleB`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#e4e7ee" />
        <stop offset="0.3" stopColor="#c0c4ce" />
        <stop offset="0.72" stopColor="#8a8f9d" />
        <stop offset="1" stopColor="#585d6a" />
      </linearGradient>
      <linearGradient id={`${id}-lontana`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6d717d" />
        <stop offset="1" stopColor="#3c3f48" />
      </linearGradient>
      <linearGradient id={`${id}-rosso`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff6b78" />
        <stop offset="0.5" stopColor="#ff2d46" />
        <stop offset="1" stopColor="#b80d26" />
      </linearGradient>
      <linearGradient id={`${id}-scarpa`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4a4d58" />
        <stop offset="1" stopColor="#1f2026" />
      </linearGradient>
      <pattern id={`${id}-fibre`} width="1.6" height="1.6" patternUnits="userSpaceOnUse">
        <path d="M0,0.8L1.6,0.8" stroke="#7a0012" strokeWidth="0.35" opacity="0.55" />
      </pattern>
      <radialGradient id={`${id}-luce`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ff2d46" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff2d46" stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}-glow`} filterUnits="userSpaceOnUse" x="-120" y="-120" width="440" height="440">
        <feGaussianBlur stdDeviation="1.8" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id={`${id}-ombra`} filterUnits="userSpaceOnUse" x="-120" y="-120" width="440" height="440">
        <feDropShadow dx="0" dy="1.2" stdDeviation="1.2" floodColor="#000" floodOpacity="0.45" />
      </filter>
    </defs>
  );
}

function Muscoli({ id, lista, ev }: { id: string; lista: { d: string; linee?: string }[]; ev: 'p' | 's' }) {
  if (!lista.length) return null;
  return (
    <g filter={ev === 'p' ? `url(#${id}-glow)` : undefined} style={{ opacity: ev === 'p' ? 'calc(0.72 + 0.28 * var(--forza, 1))' : 0.6 }}>
      {lista.map((m, i) => (
        <g key={i}>
          <path d={m.d} fill={ev === 'p' ? `url(#${id}-rosso)` : '#ff8c97'} />
          <path d={m.d} fill={`url(#${id}-fibre)`} opacity={ev === 'p' ? 0.7 : 0.35} />
          {m.linee && <path d={m.linee} fill="none" stroke="#6d0010" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />}
        </g>
      ))}
    </g>
  );
}

function muscoliDi(parte: Parte, ev: Evidenza) {
  const scegli = (l: Muscolo[]) => l.flatMap((m) => M_PROFILO[m].filter((x) => x.parte === parte));
  return { p: scegli(ev.primari), s: scegli(ev.secondari.filter((m) => !ev.primari.includes(m))) };
}

function Parte_({ id, d, def, parte, ev, lontana, pelle, extra }: {
  id: string; d: string; def?: string; parte?: Parte; ev: Evidenza; lontana?: boolean; pelle?: string; extra?: ReactNode;
}) {
  const m = parte ? muscoliDi(parte, ev) : { p: [], s: [] };
  return (
    <>
      <path d={d} fill={lontana ? `url(#${id}-lontana)` : `url(#${id}-${pelle ?? 'pelle'})`} stroke={lontana ? '#2c2f36' : '#454955'} strokeWidth={0.55} />
      {def && !lontana && <path d={def} fill="none" stroke="#3f4350" strokeWidth={0.6} strokeLinecap="round" opacity={0.55} />}
      {extra}
      <g opacity={lontana ? 0.55 : 1}>
        <Muscoli id={id} lista={m.s} ev="s" />
        <Muscoli id={id} lista={m.p} ev="p" />
      </g>
    </>
  );
}

function Braccio({ id, s, ev, lontano }: { id: string; s: { spalla: P; gomito: P; polso: P }; ev: Evidenza; lontano?: boolean }) {
  return (
    <g filter={lontano ? undefined : `url(#${id}-ombra)`}>
      <g transform={osso(s.gomito, s.polso, 26)}>
        <Parte_ id={id} d={AVAMBRACCIO} parte="avambraccio" ev={ev} lontana={lontano}
          extra={!lontano && <path d="M3,-2.2Q9,-3.6 14,-2.4T24,-1.6M8,-3Q10,-1 13.6,-0.6" fill="none" stroke="#7f8aa6" strokeWidth={0.55} strokeLinecap="round" opacity={0.75} />} />
        <path d={MANO} fill={lontano ? `url(#${id}-lontana)` : `url(#${id}-pelle)`} stroke={lontano ? '#2c2f36' : '#454955'} strokeWidth={0.55} />
        {!lontano && <path d="M28,-3.4Q29,0 28.4,3.2M31,-3.2Q31.8,0 31.2,3.2" fill="none" stroke="#454955" strokeWidth={0.45} opacity={0.7} />}
      </g>
      <g transform={osso(s.spalla, s.gomito, 28)}>
        <Parte_ id={id} d={OMERO} def={DEF_OMERO} parte="omero" ev={ev} lontana={lontano}
          extra={!lontano && <path d="M12,-3.4Q18,-4.6 24,-3" fill="none" stroke="#7f8aa6" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />} />
      </g>
    </g>
  );
}

function Gamba({ id, anca, ginocchio, caviglia, punta, ev, lontana }: { id: string; anca: P; ginocchio: P; caviglia: P; punta: P; ev: Evidenza; lontana?: boolean }) {
  return (
    <>
      <g transform={posa(caviglia, gradi(caviglia, punta))}>
        <path d={SCARPA} fill={lontana ? '#2a2c33' : `url(#${id}-scarpa)`} />
        <path d={SUOLA} fill={lontana ? '#6a6d78' : '#e9eaf0'} />
        {!lontana && <path d="M1,-2.6L6,-1.6M2.4,-1.4L7,-0.4" stroke="#8b8f9c" strokeWidth={0.5} strokeLinecap="round" />}
      </g>
      <g transform={posa(ginocchio, gradi(ginocchio, caviglia))}>
        <Parte_ id={id} d={TIBIA} def={DEF_TIBIA} parte="tibia" ev={ev} lontana={lontana} />
      </g>
      <g transform={posa(anca, gradi(anca, ginocchio))}>
        <Parte_ id={id} d={FEMORE} def={DEF_FEMORE} parte="femore" ev={ev} lontana={lontana} />
      </g>
    </>
  );
}

export function FiguraProfilo({ id, s, ev, angBusto, angTesta }: { id: string; s: Scheletro; ev: Evidenza; angBusto: number; angTesta: number }) {
  return (
    <g>
      <Braccio id={id} s={{ spalla: s.spalla2, gomito: s.gomito2, polso: s.polso2 }} ev={ev} lontano />
      <Gamba id={id} anca={s.anca2} ginocchio={s.ginocchio2} caviglia={s.caviglia2} punta={s.punta2} ev={ev} lontana />
      <g transform={posa(s.anca, angBusto)}>
        <Parte_ id={id} d={BUSTO} def={DEF_BUSTO} parte="busto" ev={ev} pelle="pelleB" />
      </g>
      <Gamba id={id} anca={s.anca} ginocchio={s.ginocchio} caviglia={s.caviglia} punta={s.punta} ev={ev} />
      <g transform={posa(s.spalla, angBusto + angTesta)}>
        <g>
          <path d={COLLO} fill={`url(#${id}-pelleB)`} stroke="#454955" strokeWidth={0.55} />
          <path d={TESTA} fill={`url(#${id}-pelleB)`} stroke="#454955" strokeWidth={0.55} />
          <path d={CAPELLI} fill="#1d1e23" />
          <path d={ORECCHIO} fill="#a3a7b3" stroke="#454955" strokeWidth={0.45} />
          <path d="M20.2,6.6Q18.4,5.2 16.6,6.4" stroke="#454955" strokeWidth={0.5} fill="none" strokeLinecap="round" opacity={0.7} />
          <path d="M8.6,6.8Q7.2,4.6 7.4,1.6" stroke="#454955" strokeWidth={0.5} fill="none" strokeLinecap="round" opacity={0.6} />
        </g>
      </g>
      <Braccio id={id} s={s} ev={ev} />
    </g>
  );
}

export function FiguraFronte({ id, s, ev, angBusto, centro }: { id: string; s: Scheletro; ev: Evidenza; angBusto: number; centro: P }) {
  const sceltiF = (lista: Muscolo[], parte: 'busto' | 'omero' | 'femore') =>
    lista.flatMap((m) => (M_FRONTE[m] ?? []).filter((x) => x.parte === parte)).flatMap((x) => (x.doppio ? [x, { ...x, d: specchiaPath(x.d) }] : [x]));
  const secondari = ev.secondari.filter((m) => !ev.primari.includes(m));
  const MusF = ({ parte }: { parte: 'busto' | 'omero' | 'femore' }) => (
    <>
      <Muscoli id={id} lista={sceltiF(secondari, parte)} ev="s" />
      <Muscoli id={id} lista={sceltiF(ev.primari, parte)} ev="p" />
    </>
  );
  const arto = (a: P, b: P, d: string, parte?: 'omero' | 'femore') => (
    <g transform={posa(a, gradi(a, b))}>
      <path d={d} fill={`url(#${id}-pelle)`} stroke="#7d8291" strokeWidth={0.45} strokeOpacity={0.7} />
      {parte && <MusF parte={parte} />}
    </g>
  );
  const piede = (c: P, verso: number) => (
    <g transform={`translate(${c[0]} ${c[1]})`}>
      <path d={curva([[-4.6, 0], [-3, -2.6], [3, -2.6], [4.6 + verso, 0], [5 + verso, 3.4], [-5, 3.4]])} fill={`url(#${id}-scarpa)`} />
      <rect x={-5.2} y={3} width={10.6} height={1.8} rx={0.9} fill="#e9eaf0" />
    </g>
  );
  return (
    <g>
      {arto(s.anca2, s.ginocchio2, F_FEMORE, 'femore')}
      {arto(s.ginocchio2, s.caviglia2, F_TIBIA)}
      {arto(s.anca, s.ginocchio, F_FEMORE, 'femore')}
      {arto(s.ginocchio, s.caviglia, F_TIBIA)}
      {piede(s.caviglia2, -1)}
      {piede(s.caviglia, 1)}
      <g transform={posa(centro, angBusto)}>
        <path d={F_BUSTO} fill={`url(#${id}-pelleB)`} stroke="#7d8291" strokeWidth={0.45} strokeOpacity={0.7} />
        <path d={F_DEF_BUSTO} fill="none" stroke="#6f7484" strokeWidth={0.55} strokeLinecap="round" opacity={0.45} />
        <MusF parte="busto" />
        <g transform="translate(52 0)">
          <path d={curva([[-1, -5], [8, -4.2], [8, 4.2], [-1, 5]])} fill={`url(#${id}-pelleB)`} />
          <g transform="translate(5 0)">
            <path d={F_TESTA} fill={`url(#${id}-pelleB)`} stroke="#7d8291" strokeWidth={0.45} />
            <path d={F_CAPELLI} fill="#1d1e23" />
            <ellipse cx={11.6} cy={-8.9} rx={3} ry={1.5} fill="#c9ccd5" />
            <ellipse cx={11.6} cy={8.9} rx={3} ry={1.5} fill="#c9ccd5" />
            <path d="M11.4,0.1L8.6,0" stroke="#454955" strokeWidth={0.5} fill="none" strokeLinecap="round" opacity={0.45} />
          </g>
        </g>
      </g>
      {arto(s.gomito2, s.polso2, F_AVAMBRACCIO)}
      <g transform={posa(s.gomito2, gradi(s.gomito2, s.polso2))}><path d={F_MANO} fill={`url(#${id}-pelle)`} stroke="#7d8291" strokeWidth={0.45} /></g>
      {arto(s.spalla2, s.gomito2, F_OMERO, 'omero')}
      {arto(s.gomito, s.polso, F_AVAMBRACCIO)}
      <g transform={posa(s.gomito, gradi(s.gomito, s.polso))}><path d={F_MANO} fill={`url(#${id}-pelle)`} stroke="#7d8291" strokeWidth={0.45} /></g>
      {arto(s.spalla, s.gomito, F_OMERO, 'omero')}
      <g transform={posa(centro, angBusto)} style={{ opacity: 'calc(0.18 + 0.3 * var(--forza, 1))', mixBlendMode: 'screen' }} pointerEvents="none">
        {sceltiF(ev.primari, 'busto').map((m, i) => <path key={i} d={m.d} fill={`url(#${id}-rosso)`} filter={`url(#${id}-glow)`} />)}
      </g>
    </g>
  );
}

/** Il muscolo principale del busto ridisegnato in trasparenza sopra tutto, per vederlo anche sotto braccia e attrezzi. */
export function RaggiX({ id, s, ev, angBusto }: { id: string; s: Scheletro; ev: Evidenza; angBusto: number }) {
  const lista = ev.primari.flatMap((m) => M_PROFILO[m].filter((x) => x.parte === 'busto'));
  if (!lista.length) return null;
  return (
    <g transform={posa(s.anca, angBusto)} style={{ opacity: 'calc(0.22 + 0.3 * var(--forza, 1))', mixBlendMode: 'screen' }} pointerEvents="none">
      {lista.map((m, i) => <path key={i} d={m.d} fill={`url(#${id}-rosso)`} filter={`url(#${id}-glow)`} />)}
    </g>
  );
}

/** Specchia un tracciato rispetto all'asse x (y → -y), per i muscoli doppi della vista frontale. */
function specchiaPath(d: string): string {
  return d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${x},${-Number(y)}`);
}
