import { useEffect } from 'react';
import { nomeEsercizio, useStato } from '../store';
import { recordNuovi } from '../analisi';
import { durata, kg, num, plurale, serieFatte, tonnellate, volumeAllenamento } from '../util';
import { Icona } from '../componenti/Icona';
import { lanciaCoriandoli } from '../componenti/Coriandoli';

export function Riepilogo({ id, onFatto }: { id: string; onFatto: () => void }) {
  const { allenamenti, esercizi } = useStato();
  const a = allenamenti.find((x) => x.id === id);
  const record = a ? recordNuovi(a, allenamenti, esercizi) : [];
  useEffect(() => { if (!a) onFatto(); }, [a, onFatto]);
  useEffect(() => { const t = setTimeout(() => lanciaCoriandoli(record.length ? 1 : 0.45), 350); return () => clearTimeout(t); }, [record.length]);
  if (!a) return null;
  const numero = allenamenti.filter((x) => x.fine && x.inizio <= a.inizio).length;

  return (
    <div className="schermata riepilogo">
      <div className="riepilogo-cima">
        <div className="sigillo"><Icona nome="spunta" dim={44} spessore={3} /></div>
        <h1>Allenamento fatto</h1>
        <p>{a.nome} · il tuo {numero}° allenamento</p>
      </div>
      <div className="statistiche">
        <div className="tessera"><small>Durata</small><strong>{durata((a.fine ?? Date.now()) - a.inizio)}</strong></div>
        <div className="tessera"><small>Volume</small><strong>{tonnellate(volumeAllenamento(a))}</strong></div>
        <div className="tessera"><small>Serie</small><strong>{serieFatte(a)}</strong></div>
        <div className="tessera"><small>Esercizi</small><strong>{a.voci.length}</strong></div>
      </div>
      {record.length > 0 ? (
        <section className="blocco">
          <h2 className="titolo-sezione"><Icona nome="trofeo" dim={20} /> {plurale(record.length, 'record nuovo', 'record nuovi')}</h2>
          {record.map((r) => (
            <div key={r.esercizioId} className="riga-record">
              <strong>{nomeEsercizio(r.esercizioId)}</strong>
              <span>
                {r.tipo === 'kg' && <>{kg(r.valore)} kg <small>prima {kg(r.prima)}</small></>}
                {r.tipo === 'e1rm' && <>massimale stimato {num(r.valore)} kg <small>prima {num(r.prima)}</small></>}
                {r.tipo === 'reps' && <>{r.valore} ripetizioni <small>prima {r.prima}</small></>}
              </span>
            </div>
          ))}
        </section>
      ) : (
        <p className="nota-tenue centrato">Nessun record oggi: la costanza conta più dei record.</p>
      )}
      <button className="tasto primario largo grande" onClick={onFatto}>Fatto</button>
    </div>
  );
}
