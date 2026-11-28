// Pagina di controllo (#tre oppure #tre/<id>): fotografie 3D di ogni esercizio in tre momenti.
import { useEffect, useState } from 'react';
import { TUTTE_LE_ESECUZIONI } from '../esecuzione/esercizi';

const PROGRAMMA = ['panca-inclinata-mp', 'croci-cavi', 'lat-machine', 'rematore-petto-appoggio', 'military-mp', 'alzate-laterali',
  'curl-manubri', 'pushdown-corda', 'hack-squat', 'stacco-rumeno', 'leg-extension', 'leg-curl-seduto', 'calf', 'crunch-cavi',
  'curl-martello', 'estensioni-testa', 'pressa', 'bulgarian', 'calf-seduto', 'leg-raise'];

export function Galleria3D() {
  const solo = decodeURIComponent(location.hash.split('/')[1] ?? '');
  const lato = Number(location.hash.split('/')[2] ?? 0) || 420;
  const ids = solo === 'tutti' ? Object.keys(TUTTE_LE_ESECUZIONI) : solo ? [solo] : PROGRAMMA;
  const [foto, setFoto] = useState<Record<string, string>>({});
  useEffect(() => {
    let vivo = true;
    (async () => {
      const { Motore3D } = await import('./motore3d');
      const c = document.createElement('canvas');
      c.width = lato; c.height = lato;
      const m = new Motore3D(c, { fermo: true });
      m.renderer.setPixelRatio(1);
      m.renderer.setSize(lato, lato, false);
      const out: Record<string, string> = {};
      for (const id of ids) {
        for (const t of [0, 0.5, 1]) {
          if (!vivo) return;
          m.carica(id);
          m.disegna(t);
          out[`${id}@${t}`] = c.toDataURL('image/png');
          setFoto({ ...out });
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      document.body.dataset.pronto = '1';
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: solo && solo !== 'tutti' ? '1fr' : 'repeat(2, 1fr)', gap: 8, padding: 8, background: '#0b0b0c' }}>
      {ids.map((id) => (
        <div key={id} style={{ background: 'radial-gradient(80% 70% at 50% 38%, #24252c 0%, #121215 72%)', borderRadius: 10 }}>
          <div style={{ color: '#ddd', font: '12px sans-serif', padding: 6 }}>{id}</div>
          <div style={{ display: 'flex' }}>
            {[0, 0.5, 1].map((t) => foto[`${id}@${t}`]
              ? <img key={t} src={foto[`${id}@${t}`]} style={{ width: '33.3%' }} />
              : <div key={t} style={{ width: '33.3%', aspectRatio: '1' }} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
