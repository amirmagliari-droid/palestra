import { useState } from 'react';
import type { Scheda, VoceScheda } from '../tipi';
import { caricaEsempio, eliminaScheda, nomeEsercizio, salvaScheda, useStato } from '../store';
import { orologio, plurale, quantoFa, uid } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Conferma, Foglio } from '../componenti/Foglio';
import { Icona } from '../componenti/Icona';
import { SceltaEsercizio } from '../componenti/SceltaEsercizio';

const RECUPERI = [30, 45, 60, 90, 120, 150, 180, 240];

export function Schede({ onInizia }: { onInizia: (s: Scheda) => void }) {
  const { schede, allenamenti } = useStato();
  const [modifica, setModifica] = useState<Scheda | null>(null);

  const nuova = () => setModifica({ id: uid(), nome: '', voci: [], ordine: schede.length });
  const sposta = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= schede.length) return;
    const lista = [...schede];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    lista.forEach((x, k) => { if (x.ordine !== k) salvaScheda({ ...x, ordine: k }); });
  };

  return (
    <div className="schermata">
      <header className="testata">
        <div>
          <small className="sopratitolo">{plurale(schede.length, 'scheda', 'schede')}</small>
          <h1>Schede</h1>
        </div>
        <button className="tasto-icona accento" onClick={nuova} aria-label="Nuova scheda"><Icona nome="piu" /></button>
      </header>

      {schede.length === 0 && (
        <div className="carta-vuota">
          <h2>Nessuna scheda</h2>
          <p>Una scheda è l'elenco degli esercizi di un allenamento, con serie, ripetizioni e recupero.</p>
          <div className="riga-tasti">
            <button className="tasto primario" onClick={nuova}>Crea la prima</button>
            <button className="tasto" onClick={caricaEsempio}>Usa l'esempio PPL</button>
          </div>
        </div>
      )}

      <ul className="lista schede">
        {schede.map((s, i) => {
          const ultima = allenamenti.find((a) => a.fine && a.schedaId === s.id);
          return (
            <li key={s.id} className="carta-scheda">
              <button className="corpo-scheda" onClick={() => setModifica(s)}>
                <strong>{s.nome || 'Senza nome'}</strong>
                <small>{plurale(s.voci.length, 'esercizio', 'esercizi')} · {plurale(s.voci.reduce((n, v) => n + v.serie, 0), 'serie', 'serie')}{ultima ? ` · fatta ${quantoFa(ultima.inizio)}` : ''}</small>
                <span className="anteprima">{s.voci.map((v) => nomeEsercizio(v.esercizioId)).join(' · ')}</span>
              </button>
              <div className="azioni-scheda">
                <button className="tasto-icona piccolo" onClick={() => sposta(i, -1)} disabled={i === 0} aria-label="Sposta su"><Icona nome="su" dim={18} /></button>
                <button className="tasto-icona piccolo" onClick={() => sposta(i, 1)} disabled={i === schede.length - 1} aria-label="Sposta giù"><Icona nome="giu" dim={18} /></button>
                <button className="tasto primario piccolo" onClick={() => onInizia(s)} disabled={!s.voci.length}><Icona nome="play" dim={16} /> Inizia</button>
              </div>
            </li>
          );
        })}
      </ul>

      {modifica && <EditorScheda iniziale={modifica} onChiudi={() => setModifica(null)} />}
    </div>
  );
}

function EditorScheda({ iniziale, onChiudi }: { iniziale: Scheda; onChiudi: () => void }) {
  const { schede, impostazioni } = useStato();
  const [s, setS] = useState<Scheda>(iniziale);
  const [scegli, setScegli] = useState(false);
  const [elimina, setElimina] = useState(false);
  const esiste = schede.some((x) => x.id === s.id);

  const cambiaVoce = (i: number, parte: Partial<VoceScheda>) =>
    setS({ ...s, voci: s.voci.map((v, j) => (j === i ? { ...v, ...parte } : v)) });
  const sposta = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= s.voci.length) return;
    const voci = [...s.voci];
    [voci[i], voci[j]] = [voci[j], voci[i]];
    setS({ ...s, voci });
  };
  const salva = () => {
    salvaScheda({ ...s, nome: s.nome.trim() || 'Nuova scheda' });
    onChiudi();
  };

  return (
    <Foglio titolo={esiste ? 'Modifica scheda' : 'Nuova scheda'} onChiudi={onChiudi} alto piede={
      <div className="riga-tasti">
        {esiste && <button className="tasto" onClick={() => setElimina(true)} aria-label="Elimina scheda"><Icona nome="cestino" /></button>}
        <button className="tasto primario" onClick={salva}>Salva</button>
      </div>
    }>
      <label className="campo-etichettato">
        <span>Nome</span>
        <input className="campo" placeholder="Es. Push · petto, spalle, tricipiti" value={s.nome}
          onChange={(e) => setS({ ...s, nome: e.target.value })} />
      </label>

      {s.voci.map((v, i) => (
        <div key={`${v.esercizioId}-${i}`} className="voce-editor">
          <div className="voce-editor-testa">
            <span className="numero-voce">{i + 1}</span>
            <strong>{nomeEsercizio(v.esercizioId)}</strong>
            <button className="tasto-icona piccolo" onClick={() => sposta(i, -1)} disabled={i === 0} aria-label="Sposta su"><Icona nome="su" dim={18} /></button>
            <button className="tasto-icona piccolo" onClick={() => sposta(i, 1)} disabled={i === s.voci.length - 1} aria-label="Sposta giù"><Icona nome="giu" dim={18} /></button>
            <button className="tasto-icona piccolo" onClick={() => setS({ ...s, voci: s.voci.filter((_, j) => j !== i) })} aria-label="Togli"><Icona nome="chiudi" dim={18} /></button>
          </div>
          <div className="voce-editor-campi">
            <label><span>Serie</span>
              <div className="contatore">
                <button onClick={() => cambiaVoce(i, { serie: Math.max(1, v.serie - 1) })} aria-label="Meno serie">−</button>
                <CampoNumero intero className="campo centro" valore={v.serie} etichetta="Serie"
                  onCambia={(n) => cambiaVoce(i, { serie: Math.min(20, Math.max(1, Math.round(n ?? 1))) })} />
                <button onClick={() => cambiaVoce(i, { serie: Math.min(20, v.serie + 1) })} aria-label="Più serie">+</button>
              </div>
            </label>
            <label><span>Ripetizioni</span>
              <input className="campo centro" value={v.ripetizioni} placeholder="8-10" inputMode="text"
                onChange={(e) => cambiaVoce(i, { ripetizioni: e.target.value })} />
            </label>
            <label><span>Recupero</span>
              <select className="campo" value={v.recupero} onChange={(e) => cambiaVoce(i, { recupero: Number(e.target.value) })}>
                {[...new Set([...RECUPERI, v.recupero])].sort((a, b) => a - b).map((r) => <option key={r} value={r}>{orologio(r)}</option>)}
              </select>
            </label>
          </div>
        </div>
      ))}

      <button className="tasto largo tratteggiato" onClick={() => setScegli(true)}><Icona nome="piu" /> Aggiungi esercizio</button>

      {scegli && (
        <SceltaEsercizio onChiudi={() => setScegli(false)} onScegli={(e) => {
          setS({ ...s, voci: [...s.voci, { esercizioId: e.id, serie: 3, ripetizioni: '8-10', recupero: impostazioni.recupero }] });
          setScegli(false);
        }} />
      )}
      {elimina && (
        <Conferma titolo="Eliminare la scheda?" si="Elimina" pericolo
          testo="Gli allenamenti già fatti con questa scheda restano nello storico."
          onNo={() => setElimina(false)} onSi={() => { eliminaScheda(s.id); onChiudi(); }} />
      )}
    </Foglio>
  );
}
