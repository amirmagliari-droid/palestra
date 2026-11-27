// Pagina di controllo (#galleria): tutte le esecuzioni in tre momenti.
import { DisegnoOmino } from './Omino';
import { TUTTE_LE_ESECUZIONI } from './esercizi';

export function Galleria() {
  const visti = new Set();
  const voci = Object.entries(TUTTE_LE_ESECUZIONI).filter(([, d]) => (visti.has(d) ? false : (visti.add(d), true)));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, padding: 8, background: '#0b0b0c' }}>
      {voci.map(([id, d]) => (
        <div key={id} style={{ background: '#161618', borderRadius: 10, padding: 4 }}>
          <div style={{ color: '#ddd', font: '12px sans-serif', padding: 4 }}>{id}</div>
          <div style={{ display: 'flex' }}>
            {[0, 0.5, 1].map((t) => (
              <svg key={t} viewBox="0 0 200 200" style={{ width: '33%' }}>
                <defs><filter id="g" filterUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
                <DisegnoOmino def={d} t={t} glow="g" />
              </svg>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
