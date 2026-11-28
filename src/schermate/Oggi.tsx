import { lazy, Suspense, useEffect, useState } from 'react';
import { supporta3D } from '../tre/supporto';
import { Protezione3D } from '../tre/Protezione3D';
import type { Allenamento, Scheda } from '../tipi';
import { nomeEsercizio, useStato } from '../store';
import { CartaProgramma } from './Schede';
import { perSettimana, prossimaScheda, settimaneDiFila } from '../analisi';
import { durata, giorno, giornoLungo, inizioGiorno, inizioSettimana, kg, plurale, quantoFa, serieFatte, tonnellate, volumeAllenamento } from '../util';
import { DettaglioAllenamento } from '../componenti/DettaglioAllenamento';
import { Icona } from '../componenti/Icona';
import { Numero } from '../componenti/Numero';
import { esecuzioneDi } from '../esecuzione/esercizi';
import { NOMI_MUSCOLI, Omino, type Muscolo } from '../esecuzione/Omino';

const Scena3D = lazy(() => import('../tre/Scena3D'));

function saluto(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Buonanotte';
  if (h < 13) return 'Buongiorno';
  if (h < 18) return 'Buon pomeriggio';
  return 'Buonasera';
}

/** Durata stimata: serie × (40 s di lavoro + recupero) + 1 minuto per ogni serie di riscaldamento. */
function minutiStimati(s: Scheda): number {
  const sec = s.voci.reduce((n, v) => n + v.serie * (40 + v.recupero) + (v.riscaldamento ?? 0) * 60, 0);
  return Math.round(sec / 60 / 5) * 5;
}

/** I sette giorni della settimana con quelli in cui ti sei allenato. */
function Settimana() {
  const { allenamenti, impostazioni } = useStato();
  const lunedi = inizioSettimana(Date.now());
  const oggi = inizioGiorno(Date.now());
  const giorni = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunedi);
    d.setDate(d.getDate() + i);
    return d.getTime();
  });
  const fatti = new Set(allenamenti.filter((a) => a.fine).map((a) => inizioGiorno(a.inizio)));
  const inCorso = allenamenti.some((a) => !a.fine && inizioGiorno(a.inizio) === oggi);
  const quanti = giorni.filter((g) => fatti.has(g)).length;
  const meta = impostazioni.profilo?.giorni ?? 4;
  return (
    <section className="settimana">
      <div className="settimana-testa">
        <span>Questa settimana</span>
        <strong>{quanti}<small>/{meta}</small></strong>
      </div>
      <div className="settimana-giorni">
        {giorni.map((g, i) => {
          const fatto = fatti.has(g);
          const eOggi = g === oggi;
          return (
            <div key={g} className={`giorno${fatto ? ' fatto' : ''}${eOggi ? ' oggi' : ''}${eOggi && inCorso ? ' in-corso' : ''}${g > oggi ? ' futuro' : ''}`}
              style={{ animationDelay: `${i * 45}ms` }}>
              <small>{'LMMGVSD'[i]}</small>
              <span>{fatto ? <Icona nome="spunta" dim={14} spessore={3} /> : new Date(g).getDate()}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Carta principale: la scheda di oggi con l'omino che esegue i suoi esercizi uno dopo l'altro. */
function EroeAllenamento({ scheda, onInizia }: { scheda: Scheda; onInizia: () => void }) {
  const { esercizi } = useStato();
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % Math.max(1, scheda.voci.length)), 4400);
    return () => clearInterval(t);
  }, [scheda.voci.length]);
  const voce = scheda.voci[i % Math.max(1, scheda.voci.length)];
  const serie = scheda.voci.reduce((n, v) => n + v.serie, 0);
  const [nome, dettaglio] = scheda.nome.split('·').map((x) => x.trim());
  const def = voce ? esecuzioneDi(voce.esercizioId, esercizi.find((x) => x.id === voce.esercizioId)?.gruppo).def : null;

  return (
    <section className="eroe-allenamento">
      <div className="eroe-palco" aria-hidden="true">
        <div className="eroe-alone" />
        {def && (supporta3D()
          ? <div className="eroe-omino tre">
              <Protezione3D ripiego={<Omino def={def} piccolo />}>
                <Suspense fallback={<Omino def={def} piccolo />}>
                  <Scena3D esercizioId={voce.esercizioId} gruppo={esercizi.find((x) => x.id === voce.esercizioId)?.gruppo} didascalia={false} suggerimento={false} />
                </Suspense>
              </Protezione3D>
            </div>
          : <div key={voce.esercizioId} className="eroe-omino"><Omino def={def} piccolo /></div>)}
      </div>
      <div className="eroe-testo">
        <span className="etichetta-carta">Tocca a</span>
        <h2>{nome}</h2>
        {dettaglio && <p className="eroe-sotto">{dettaglio}</p>}
        <div className="eroe-meta">
          <span><b>{scheda.voci.length}</b> esercizi</span>
          <span><b>{serie}</b> serie</span>
          <span>~<b>{minutiStimati(scheda)}</b> min</span>
        </div>
      </div>
      {voce && (
        <div key={`n${i}`} className="eroe-esercizio">
          <span className="eroe-indice">{(i % scheda.voci.length) + 1}/{scheda.voci.length}</span>
          <span className="eroe-nome">{nomeEsercizio(voce.esercizioId)}</span>
          <span className="eroe-carico">{voce.serie}×{voce.ripetizioni}{voce.kg != null ? ` · ${kg(voce.kg)} kg` : ''}</span>
          {def && <span className="eroe-muscolo">{def.primari.map((m: Muscolo) => NOMI_MUSCOLI[m]).join(' · ')}</span>}
        </div>
      )}
      <button className="tasto primario grande largo eroe-via" onClick={onInizia}>
        <Icona nome="play" dim={18} /> Inizia allenamento
      </button>
    </section>
  );
}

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
          <small className="sopratitolo">{saluto()} · {giornoLungo(new Date())}</small>
          <h1>Oggi</h1>
        </div>
        <button className="tasto-icona vetro" onClick={onImpostazioni} aria-label="Impostazioni"><Icona nome="impostazioni" /></button>
      </header>

      <Settimana />

      {attivo ? (
        <button className="carta-in-corso" onClick={onRiprendi}>
          <span className="pallino" />
          <span className="etichetta-carta">In corso da {durata(Date.now() - attivo.inizio)}</span>
          <strong>{attivo.nome}</strong>
          <span className="cta"><Icona nome="play" dim={18} /> Riprendi</span>
        </button>
      ) : prossima ? (
        <>
          <EroeAllenamento scheda={prossima} onInizia={() => onInizia(prossima)} />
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

      <div className="statistiche">
        <div className="tessera"><small>Allenamenti</small><strong><Numero valore={settimana.allenamenti} formato={(n) => String(Math.round(n))} /></strong><span>questa settimana</span></div>
        <div className="tessera"><small>Di fila</small><strong><Numero valore={fila} formato={(n) => String(Math.round(n))} /></strong><span>{fila === 1 ? 'settimana' : 'settimane'}</span></div>
        <div className="tessera"><small>Volume</small><strong><Numero valore={settimana.volume} formato={tonnellate} /></strong><span>sollevato</span></div>
      </div>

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
