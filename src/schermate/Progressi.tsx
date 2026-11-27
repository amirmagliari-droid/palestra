import { useMemo, useState } from 'react';
import { nomeEsercizio, useStato } from '../store';
import { perSettimana, seriePerGruppo, storicoEsercizio, type Sessione } from '../analisi';
import { giorno, giornoBreve, kg, num, quantoFa, tonnellate } from '../util';
import { GraficoBarre, GraficoLinea } from '../componenti/Grafico';
import { Foglio } from '../componenti/Foglio';
import { Icona } from '../componenti/Icona';

type Vista = 'esercizi' | 'settimane';

export function Progressi() {
  const { allenamenti, esercizi } = useStato();
  const [vista, setVista] = useState<Vista>('esercizi');
  const [scelto, setScelto] = useState<string | null>(null);

  const conDati = useMemo(() => {
    const out: { id: string; sessioni: Sessione[] }[] = [];
    const visti = new Set<string>();
    for (const a of allenamenti) {
      if (!a.fine) continue;
      for (const v of a.voci) {
        if (visti.has(v.esercizioId)) continue;
        visti.add(v.esercizioId);
        const sessioni = storicoEsercizio(v.esercizioId, allenamenti);
        if (sessioni.length) out.push({ id: v.esercizioId, sessioni });
      }
    }
    return out;
  }, [allenamenti]);

  const settimane = useMemo(() => perSettimana(allenamenti, 12), [allenamenti]);
  const gruppi = useMemo(() => seriePerGruppo(allenamenti, esercizi, 7), [allenamenti, esercizi]);
  const maxGruppo = Math.max(...gruppi.map((g) => g.serie), 1);
  const fatti = allenamenti.filter((a) => a.fine);

  return (
    <div className="schermata">
      <header className="testata">
        <div>
          <small className="sopratitolo">{fatti.length} allenamenti in tutto</small>
          <h1>Progressi</h1>
        </div>
      </header>

      <div className="segmenti" role="tablist">
        <button role="tab" aria-selected={vista === 'esercizi'} className={vista === 'esercizi' ? 'attivo' : ''} onClick={() => setVista('esercizi')}>Esercizi</button>
        <button role="tab" aria-selected={vista === 'settimane'} className={vista === 'settimane' ? 'attivo' : ''} onClick={() => setVista('settimane')}>Settimane</button>
      </div>

      {fatti.length === 0 && (
        <div className="vuoto">
          <Icona nome="progressi" dim={36} />
          <p>Dopo il primo allenamento qui vedrai grafici dei carichi, record e volume.</p>
        </div>
      )}

      {vista === 'esercizi' && conDati.length > 0 && (
        <ul className="lista">
          {conDati.map(({ id, sessioni }) => {
            const ultima = sessioni[sessioni.length - 1];
            const prima = sessioni.length > 1 ? sessioni[sessioni.length - 2] : null;
            const delta = prima ? ultima.migliorE1rm - prima.migliorE1rm : 0;
            const migliore = Math.max(...sessioni.map((s) => s.migliorE1rm));
            return (
              <li key={id}>
                <button className="riga-progresso" onClick={() => setScelto(id)}>
                  <span className="corpo-storico">
                    <strong>{nomeEsercizio(id)}</strong>
                    <small>{sessioni.length} volte · ultima {quantoFa(ultima.data)}</small>
                  </span>
                  <span className="valore-progresso">
                    <strong>{ultima.maxKg ? `${kg(ultima.maxKg)} kg` : `${ultima.maxReps} rip.`}</strong>
                    {prima && delta !== 0 && (
                      <small className={delta > 0 ? 'su' : 'giu'}>{delta > 0 ? '▲' : '▼'} {num(Math.abs(delta))} kg 1RM</small>
                    )}
                    {ultima.migliorE1rm === migliore && sessioni.length > 1 && delta > 0 && <small className="su">record</small>}
                  </span>
                  <Icona nome="destra" dim={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {vista === 'settimane' && fatti.length > 0 && (
        <>
          <section className="blocco carta">
            <h2 className="titolo-sezione">Volume per settimana</h2>
            <p className="nota-tenue">kg × ripetizioni di tutte le serie, ultime 12 settimane</p>
            <GraficoBarre formato={tonnellate}
              barre={settimane.map((s) => ({ etichetta: giornoBreve(s.inizio), valore: s.volume }))} />
          </section>
          <section className="blocco carta">
            <h2 className="titolo-sezione">Allenamenti per settimana</h2>
            <GraficoBarre formato={(n) => String(Math.round(n))} altezza={130}
              barre={settimane.map((s) => ({ etichetta: giornoBreve(s.inizio), valore: s.allenamenti }))} />
          </section>
          <section className="blocco carta">
            <h2 className="titolo-sezione">Serie per muscolo · ultimi 7 giorni</h2>
            <p className="nota-tenue">Per crescere di solito servono circa 10–20 serie a settimana per muscolo.</p>
            {gruppi.length === 0 && <p className="nota-tenue">Nessuna serie negli ultimi 7 giorni.</p>}
            <div className="barre-orizzontali">
              {gruppi.map((g) => (
                <div key={g.gruppo} className="barra-o">
                  <span>{g.gruppo}</span>
                  <div><i style={{ width: `${(g.serie / maxGruppo) * 100}%` }} className={g.serie >= 10 ? 'pieno' : ''} /></div>
                  <strong>{g.serie}</strong>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {scelto && <DettaglioEsercizio id={scelto} onChiudi={() => setScelto(null)} />}
    </div>
  );
}

function DettaglioEsercizio({ id, onChiudi }: { id: string; onChiudi: () => void }) {
  const { allenamenti, esercizi } = useStato();
  const [metrica, setMetrica] = useState<'e1rm' | 'kg' | 'volume'>('e1rm');
  const sessioni = useMemo(() => storicoEsercizio(id, allenamenti), [id, allenamenti]);
  const libero = esercizi.find((e) => e.id === id)?.corpoLibero && sessioni.every((s) => !s.maxKg);
  if (!sessioni.length) return null;

  const migliorE1rm = sessioni.reduce((m, s) => (s.migliorE1rm > m.migliorE1rm ? s : m));
  const migliorKg = sessioni.reduce((m, s) => (s.maxKg > m.maxKg ? s : m));
  const migliorVol = sessioni.reduce((m, s) => (s.volume > m.volume ? s : m));
  const migliorReps = sessioni.reduce((m, s) => (s.maxReps > m.maxReps ? s : m));
  const valore = (s: Sessione) => (libero ? s.maxReps : metrica === 'e1rm' ? s.migliorE1rm : metrica === 'kg' ? s.maxKg : s.volume);

  return (
    <Foglio titolo={nomeEsercizio(id)} onChiudi={onChiudi} alto>
      {!libero && (
        <div className="segmenti piccoli">
          <button className={metrica === 'e1rm' ? 'attivo' : ''} onClick={() => setMetrica('e1rm')}>Massimale stimato</button>
          <button className={metrica === 'kg' ? 'attivo' : ''} onClick={() => setMetrica('kg')}>Peso max</button>
          <button className={metrica === 'volume' ? 'attivo' : ''} onClick={() => setMetrica('volume')}>Volume</button>
        </div>
      )}
      <div className="carta grafico-carta">
        <GraficoLinea punti={sessioni.map((s) => ({ x: s.data, y: valore(s) }))}
          formato={(n) => (libero ? String(Math.round(n)) : metrica === 'volume' ? tonnellate(n) : num(n))} />
      </div>
      {!libero && metrica === 'e1rm' && (
        <p className="nota-tenue">Il massimale stimato (1RM) è quanto potresti sollevare per una ripetizione, calcolato dalle tue serie: così confronti serie da 5 e da 10.</p>
      )}

      <div className="statistiche due">
        {libero ? (
          <div className="tessera"><small>Più ripetizioni</small><strong>{migliorReps.maxReps}</strong><span>{giornoBreve(migliorReps.data)}</span></div>
        ) : (
          <>
            <div className="tessera"><small>Peso massimo</small><strong>{kg(migliorKg.maxKg)} kg</strong><span>{giornoBreve(migliorKg.data)}</span></div>
            <div className="tessera"><small>Massimale stimato</small><strong>{num(migliorE1rm.migliorE1rm)} kg</strong><span>{giornoBreve(migliorE1rm.data)}</span></div>
            <div className="tessera"><small>Volume migliore</small><strong>{tonnellate(migliorVol.volume)}</strong><span>{giornoBreve(migliorVol.data)}</span></div>
          </>
        )}
        <div className="tessera"><small>Sessioni</small><strong>{sessioni.length}</strong><span>dal {giornoBreve(sessioni[0].data)}</span></div>
      </div>

      <h3 className="titolo-sezione">Storico</h3>
      {[...sessioni].reverse().map((s) => (
        <div key={s.id} className="dettaglio-voce">
          <strong>{giorno(s.data)}</strong>
          <div className="serie-pillole">
            {s.serie.map((x, i) => <span key={i}>{kg(x.kg ?? 0)} × {x.reps}</span>)}
          </div>
        </div>
      ))}
    </Foglio>
  );
}
