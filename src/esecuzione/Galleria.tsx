// Pagina di controllo (#galleria): tutte le esecuzioni in tre momenti.
// Con #galleria/<id> mostra un solo esercizio, grande.
import { DefsFigura } from './Figura';
import { DefsAttrezzi, DisegnoOmino } from './Omino';
import { TUTTE_LE_ESECUZIONI } from './esercizi';

export function Galleria() {
  const solo = decodeURIComponent(location.hash.split('/')[1] ?? '');
  const momento = location.hash.split('/')[2];
  const tempi = momento != null ? [Number(momento)] : [0, 0.5, 1];
  const visti = new Set();
  const voci = Object.entries(TUTTE_LE_ESECUZIONI)
    .filter(([id]) => !solo || id === solo)
    .filter(([, d]) => (visti.has(d) ? false : (visti.add(d), true)));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: solo ? '1fr' : 'repeat(2, 1fr)', gap: 8, padding: 8, background: '#0b0b0c' }}>
      {voci.map(([id, d]) => (
        <div key={id} style={{ background: '#161618', borderRadius: 10, padding: 4 }}>
          <div style={{ color: '#ddd', font: '12px sans-serif', padding: 4 }}>{id}</div>
          <div style={{ display: 'flex' }}>
            {tempi.map((t) => (
              <svg key={t} viewBox="0 0 200 200" style={{ width: `${100 / tempi.length}%` }}>
                <DefsAttrezzi />
                <DefsFigura id={`g${t * 10}`} />
                <DisegnoOmino def={d} t={t} glow={`g${t * 10}`} />
              </svg>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
