import { useMemo, useState } from 'react';
import { GRUPPI, type Esercizio, type Gruppo } from '../tipi';
import { salvaEsercizio, useStato } from '../store';
import { uid } from '../util';
import { Foglio } from './Foglio';
import { Icona } from './Icona';

const normalizza = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Elenco degli esercizi con ricerca, filtro per muscolo e creazione di uno nuovo. */
export function SceltaEsercizio({ onScegli, onChiudi, titolo = 'Aggiungi esercizio' }: {
  onScegli: (e: Esercizio) => void;
  onChiudi: () => void;
  titolo?: string;
}) {
  const { esercizi, allenamenti } = useStato();
  const [cerca, setCerca] = useState('');
  const [gruppo, setGruppo] = useState<Gruppo | null>(null);
  const [nuovo, setNuovo] = useState<{ gruppo: Gruppo; corpoLibero: boolean } | null>(null);

  // Prima quelli usati più spesso.
  const uso = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of allenamenti) for (const v of a.voci) m.set(v.esercizioId, (m.get(v.esercizioId) ?? 0) + 1);
    return m;
  }, [allenamenti]);

  const q = normalizza(cerca.trim());
  const elenco = esercizi
    .filter((e) => (!gruppo || e.gruppo === gruppo) && (!q || normalizza(e.nome).includes(q)))
    .sort((a, b) => (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0) || a.nome.localeCompare(b.nome, 'it'));

  const crea = () => {
    if (!nuovo || !cerca.trim()) return;
    const e: Esercizio = { id: uid(), nome: cerca.trim(), gruppo: nuovo.gruppo, ...(nuovo.corpoLibero ? { corpoLibero: true } : {}) };
    salvaEsercizio(e);
    onScegli(e);
  };

  return (
    <Foglio titolo={titolo} onChiudi={onChiudi} alto>
      <label className="cerca">
        <Icona nome="cerca" dim={18} />
        <input type="search" placeholder="Cerca o scrivi un esercizio nuovo" value={cerca}
          onChange={(e) => setCerca(e.target.value)} />
      </label>
      <div className="chips">
        <button className={`chip${!gruppo ? ' attivo' : ''}`} onClick={() => setGruppo(null)}>Tutti</button>
        {GRUPPI.map((g) => (
          <button key={g} className={`chip${gruppo === g ? ' attivo' : ''}`} onClick={() => setGruppo(gruppo === g ? null : g)}>{g}</button>
        ))}
      </div>

      {cerca.trim() && !esercizi.some((e) => normalizza(e.nome) === q) && (
        nuovo ? (
          <div className="scheda-nuovo">
            <p>Nuovo esercizio: <strong>{cerca.trim()}</strong></p>
            <div className="chips a-capo">
              {GRUPPI.map((g) => (
                <button key={g} className={`chip${nuovo.gruppo === g ? ' attivo' : ''}`} onClick={() => setNuovo({ ...nuovo, gruppo: g })}>{g}</button>
              ))}
            </div>
            <label className="interruttore">
              <input type="checkbox" checked={nuovo.corpoLibero} onChange={(e) => setNuovo({ ...nuovo, corpoLibero: e.target.checked })} />
              <span>A corpo libero (i kg sono facoltativi)</span>
            </label>
            <button className="tasto primario largo" onClick={crea}>Crea e aggiungi</button>
          </div>
        ) : (
          <button className="riga-esercizio crea" onClick={() => setNuovo({ gruppo: gruppo ?? 'Altro', corpoLibero: false })}>
            <Icona nome="piu" /> <span>Crea «{cerca.trim()}»</span>
          </button>
        )
      )}

      <ul className="elenco-esercizi">
        {elenco.map((e) => (
          <li key={e.id}>
            <button className="riga-esercizio" onClick={() => onScegli(e)}>
              <span>
                <strong>{e.nome}</strong>
                <small>{e.gruppo}{uso.get(e.id) ? ` · ${uso.get(e.id)} volte` : ''}</small>
              </span>
              <Icona nome="piu" dim={20} />
            </button>
          </li>
        ))}
        {elenco.length === 0 && !cerca && <li className="vuoto-piccolo">Nessun esercizio in questo gruppo.</li>}
      </ul>
    </Foglio>
  );
}
