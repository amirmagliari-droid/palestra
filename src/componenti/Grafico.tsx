import { useId } from 'react';
import { giornoBreve } from '../util';

const L = 340;
const SX = 40, DX = 10, SU = 14, GIU = 24;

function scala(min: number, max: number) {
  if (min === max) { min -= 1; max += 1; }
  const margine = (max - min) * 0.12;
  return [min - margine, max + margine] as const;
}

/** Linea nel tempo (es. massimale stimato, peso). */
export function GraficoLinea({ punti, formato, altezza = 180, media, fascia }: {
  punti: { x: number; y: number }[];
  formato: (n: number) => string;
  altezza?: number;
  /** Seconda linea tratteggiata (es. media mobile). */
  media?: { x: number; y: number }[];
  /** Fascia obiettivo (es. proiezione del peso). */
  fascia?: { x: number; min: number; max: number }[];
}) {
  const id = useId();
  if (punti.length === 0) return null;
  const tutti = [...punti, ...(media ?? []), ...(fascia ?? []).flatMap((f) => [{ x: f.x, y: f.min }, { x: f.x, y: f.max }])];
  const [y0, y1] = scala(Math.min(...tutti.map((p) => p.y)), Math.max(...tutti.map((p) => p.y)));
  const x0 = Math.min(...tutti.map((p) => p.x));
  const x1 = Math.max(...tutti.map((p) => p.x));
  const H = altezza;
  const px = (x: number) => (x1 === x0 ? (SX + L - DX) / 2 : SX + ((x - x0) / (x1 - x0)) * (L - SX - DX));
  const py = (y: number) => SU + (1 - (y - y0) / (y1 - y0)) * (H - SU - GIU);
  const linea = (p: { x: number; y: number }[]) => p.map((q, i) => `${i ? 'L' : 'M'}${px(q.x).toFixed(1)},${py(q.y).toFixed(1)}`).join('');
  const d = linea(punti);
  const area = `${d}L${px(punti[punti.length - 1].x)},${H - GIU}L${px(punti[0].x)},${H - GIU}Z`;
  const tacche = [0, 0.5, 1].map((f) => y0 + (y1 - y0) * (0.12 / 1.24 + f * (1 / 1.24)));
  const ultimo = punti[punti.length - 1];

  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Grafico">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accento)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--accento)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {tacche.map((t, i) => (
        <g key={i}>
          <line x1={SX} x2={L - DX} y1={py(t)} y2={py(t)} className="griglia" />
          <text x={SX - 6} y={py(t) + 4} textAnchor="end" className="etichetta-asse">{formato(t)}</text>
        </g>
      ))}
      {fascia && fascia.length > 1 && (
        <path className="fascia" d={`${fascia.map((f, i) => `${i ? 'L' : 'M'}${px(f.x).toFixed(1)},${py(f.max).toFixed(1)}`).join('')}${[...fascia].reverse().map((f) => `L${px(f.x).toFixed(1)},${py(f.min).toFixed(1)}`).join('')}Z`} />
      )}
      {punti.length > 1 && <path d={area} fill={`url(#${id})`} className="area-anim" />}
      {media && media.length > 1 && <path d={linea(media)} className="linea-media" />}
      {punti.length > 1 && <path d={d} className="linea disegna" pathLength={1} />}
      {punti.length <= 24 && punti.map((p, i) => <circle key={i} cx={px(p.x)} cy={py(p.y)} r={2.5} className="punto" style={{ animationDelay: `${300 + (i / punti.length) * 700}ms` }} />)}
      <circle cx={px(ultimo.x)} cy={py(ultimo.y)} r={5} className="punto-ultimo" />
      <text x={SX} y={H - 6} className="etichetta-asse">{giornoBreve(x0)}</text>
      {x1 !== x0 && <text x={L - DX} y={H - 6} textAnchor="end" className="etichetta-asse">{giornoBreve(x1)}</text>}
    </svg>
  );
}

/** Barre verticali (es. volume per settimana). L'ultima è evidenziata. */
export function GraficoBarre({ barre, formato, altezza = 170 }: {
  barre: { etichetta: string; valore: number }[];
  formato: (n: number) => string;
  altezza?: number;
}) {
  if (barre.length === 0) return null;
  const H = altezza;
  const max = Math.max(...barre.map((b) => b.valore), 1);
  const passo = (L - 8) / barre.length;
  const larg = Math.min(26, passo * 0.64);
  const ogni = Math.ceil(barre.length / 6);
  return (
    <svg className="grafico" viewBox={`0 0 ${L} ${H}`} role="img" aria-label="Grafico a barre">
      <line x1={4} x2={L - 4} y1={H - GIU} y2={H - GIU} className="griglia" />
      {barre.map((b, i) => {
        const h = (b.valore / max) * (H - GIU - 22);
        const x = 4 + i * passo + (passo - larg) / 2;
        const ultima = i === barre.length - 1;
        return (
          <g key={i}>
            <rect x={x} y={H - GIU - h} width={larg} height={Math.max(h, b.valore ? 2 : 0)} rx={4}
              className={ultima ? 'barra attiva' : 'barra'} style={{ animationDelay: `${i * 45}ms` }} />
            {(ultima || b.valore === max) && b.valore > 0 && (
              <text x={x + larg / 2} y={H - GIU - h - 6} textAnchor="middle" className="etichetta-valore">{formato(b.valore)}</text>
            )}
            {(i % ogni === (barre.length - 1) % ogni) && (
              <text x={x + larg / 2} y={H - 6} textAnchor="middle" className="etichetta-asse">{b.etichetta}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
