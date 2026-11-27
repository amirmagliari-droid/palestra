import { useState } from 'react';
import type { Allenamento } from '../tipi';
import { eliminaAllenamento, nomeEsercizio, useStato } from '../store';
import { recordNuovi } from '../analisi';
import { durata, giornoLungo, kg, num, serieValida, tonnellate, volumeAllenamento } from '../util';
import { Conferma, Foglio } from './Foglio';
import { Icona } from './Icona';

export function DettaglioAllenamento({ a, onChiudi, onRipeti }: {
  a: Allenamento;
  onChiudi: () => void;
  onRipeti: (a: Allenamento) => void;
}) {
  const { allenamenti, esercizi } = useStato();
  const [elimina, setElimina] = useState(false);
  const record = recordNuovi(a, allenamenti, esercizi);
  const serie = a.voci.reduce((n, v) => n + v.serie.filter(serieValida).length, 0);

  return (
    <Foglio titolo={a.nome} onChiudi={onChiudi} alto piede={
      <div className="riga-tasti">
        <button className="tasto" onClick={() => setElimina(true)} aria-label="Elimina"><Icona nome="cestino" /></button>
        <button className="tasto primario" onClick={() => onRipeti(a)}><Icona nome="ripeti" dim={18} /> Rifallo oggi</button>
      </div>
    }>
      <p className="data-dettaglio">{giornoLungo(a.inizio)}</p>
      <div className="mini-statistiche">
        <div><strong>{durata((a.fine ?? Date.now()) - a.inizio)}</strong><small>durata</small></div>
        <div><strong>{serie}</strong><small>serie</small></div>
        <div><strong>{tonnellate(volumeAllenamento(a))}</strong><small>volume</small></div>
      </div>
      {record.length > 0 && (
        <div className="record-lista">
          {record.map((r) => (
            <div key={r.esercizioId} className="record"><Icona nome="trofeo" dim={18} />
              <span><strong>{nomeEsercizio(r.esercizioId)}</strong> · {r.tipo === 'kg' ? `${kg(r.valore)} kg` : r.tipo === 'reps' ? `${r.valore} ripetizioni` : `massimale stimato ${num(r.valore)} kg`}</span>
            </div>
          ))}
        </div>
      )}
      {a.nota && <p className="nota-allenamento">“{a.nota}”</p>}
      {a.voci.map((v) => (
        <div key={v.id} className="dettaglio-voce">
          <strong>{nomeEsercizio(v.esercizioId)}</strong>
          <div className="serie-pillole">
            {v.serie.filter(serieValida).map((s, i) => <span key={i}>{kg(s.kg ?? 0)} × {s.reps}</span>)}
          </div>
        </div>
      ))}
      {elimina && (
        <Conferma titolo="Eliminare l'allenamento?" si="Elimina" pericolo
          testo="Sparirà anche dai grafici e dai record. Non si può annullare."
          onNo={() => setElimina(false)} onSi={() => { eliminaAllenamento(a.id); onChiudi(); }} />
      )}
    </Foglio>
  );
}
