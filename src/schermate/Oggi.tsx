import { useState } from 'react';
import type { Allenamento, Scheda } from '../tipi';
import { nomeEsercizio, useStato } from '../store';
import { CartaProgramma } from './Schede';
import { perSettimana, prossimaScheda, settimaneDiFila } from '../analisi';
import { durata, giorno, giornoLungo, plurale, quantoFa, serieFatte, tonnellate, volumeAllenamento } from '../util';
import { DettaglioAllenamento } from '../componenti/DettaglioAllenamento';
import { Icona } from '../componenti/Icona';
import { Numero } from '../componenti/Numero';

export function Oggi({ onInizia, onRiprendi, onVaiSchede, onImpostazioni }: {
  onInizia: (da?: Scheda | Allenamento) => void;
  onRiprendi: () => void;
  onVaiSchede: () => void;
  onImpostazioni: () => void;
}) {
  const { schede, allenamenti, impostazioni } = useStato();
  const [aperto, setAperto] = useState<Allenamento | null>(null);
  const [tutti, setTutti] = useState(false);
  const fatti = allenamenti.filter((a) => a.fine);
  const attivo = allenamenti.find((a) => !a.fine);
  const prossima = prossimaScheda(schede, allenamenti);
  const settimana = perSettimana(allenamenti, 1)[0];
  const fila = settimaneDiFila(allenamenti);
  const giorniBackup = impostazioni.ultimoBackup ? (Date.now() - impostazioni.ultimoBackup) / 86400000 : Infinity;
  const ricordaBackup = fatti.length >= 3 && giorniBackup > 14;
  const storico = tutti ? fatti : fatti.slice(0, 6);

  return (
    <div className="schermata">
      <header className="testata">
        <div>
          <small className="sopratitolo">{giornoLungo(new Date())}</small>
          <h1>Oggi</h1>
        </div>
        <button className="tasto-icona" onClick={onImpostazioni} aria-label="Impostazioni"><Icona nome="impostazioni" /></button>
      </header>

      <div className="statistiche">
        <div className="tessera"><small>Settimana</small><strong><Numero valore={settimana.allenamenti} formato={(n) => String(Math.round(n))} /></strong><span>{settimana.allenamenti === 1 ? 'allenamento' : 'allenamenti'}</span></div>
        <div className="tessera"><small>Di fila</small><strong><Numero valore={fila} formato={(n) => String(Math.round(n))} /></strong><span>{fila === 1 ? 'settimana' : 'settimane'}</span></div>
        <div className="tessera"><small>Volume</small><strong><Numero valore={settimana.volume} formato={tonnellate} /></strong><span>questa settimana</span></div>
      </div>

      {attivo ? (
        <button className="carta-inizia attiva" onClick={onRiprendi}>
          <span className="etichetta-carta">In corso da {durata(Date.now() - attivo.inizio)}</span>
          <strong>{attivo.nome}</strong>
          <span className="cta"><Icona nome="play" dim={18} /> Riprendi</span>
        </button>
      ) : prossima ? (
        <>
          <button className="carta-inizia" onClick={() => onInizia(prossima)}>
            <span className="etichetta-carta">Tocca a</span>
            <strong>{prossima.nome}</strong>
            <span className="anteprima">{prossima.voci.slice(0, 4).map((v) => nomeEsercizio(v.esercizioId)).join(' · ')}{prossima.voci.length > 4 ? ' …' : ''}</span>
            <span className="cta"><Icona nome="play" dim={18} /> Inizia</span>
          </button>
          <div className="altre-schede">
            {schede.filter((s) => s.id !== prossima.id).map((s) => (
              <button key={s.id} className="pillola-scheda" onClick={() => onInizia(s)}>{s.nome.split('·')[0].trim()}</button>
            ))}
            <button className="pillola-scheda tenue" onClick={() => onInizia()}><Icona nome="piu" dim={16} /> Libero</button>
          </div>
        </>
      ) : (
        <>
          <CartaProgramma />
          <div className="riga-tasti">
            <button className="tasto" onClick={onVaiSchede}>Crea una scheda mia</button>
            <button className="tasto" onClick={() => onInizia()}>Allenamento libero</button>
          </div>
        </>
      )}
      {!attivo && prossima && !schede.some((x) => x.id.startsWith('ul-')) && <CartaProgramma />}

      {ricordaBackup && (
        <button className="avviso-backup" onClick={onImpostazioni}>
          <Icona nome="scarica" dim={20} />
          <span><strong>Fai un backup</strong> I dati stanno solo su questo telefono: salvane una copia.</span>
        </button>
      )}

      <section className="blocco">
        <h2 className="titolo-sezione">Storico</h2>
        {fatti.length === 0 && <p className="nota-tenue">Qui compariranno i tuoi allenamenti.</p>}
        <ul className="lista">
          {storico.map((a) => (
            <li key={a.id}>
              <button className="riga-storico" onClick={() => setAperto(a)}>
                <span className="giorno-storico">{giorno(a.inizio)}</span>
                <span className="corpo-storico">
                  <strong>{a.nome}</strong>
                  <small>{quantoFa(a.inizio)} · {durata((a.fine ?? 0) - a.inizio)} · {plurale(serieFatte(a), 'serie', 'serie')} · {tonnellate(volumeAllenamento(a))}</small>
                </span>
                <Icona nome="destra" dim={18} />
              </button>
            </li>
          ))}
        </ul>
        {fatti.length > 6 && (
          <button className="tasto-testo centrato" onClick={() => setTutti(!tutti)}>
            {tutti ? 'Mostra meno' : `Mostra tutti (${fatti.length})`}
          </button>
        )}
      </section>

      {aperto && (
        <DettaglioAllenamento a={aperto} onChiudi={() => setAperto(null)}
          onRipeti={(a) => { setAperto(null); onInizia(a); }} />
      )}
    </div>
  );
}
