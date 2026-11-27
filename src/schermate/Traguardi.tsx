import { useMemo, useState } from 'react';
import type { Traguardo, TipoTraguardo } from '../tipi';
import { eliminaTraguardo, leggiStato, salvaTraguardo, useStato, type Stato } from '../store';
import { analizza, MISURE_CORPO, type ChiaveMisura } from '../fisico';
import { storicoEsercizio } from '../analisi';
import { ALZATE_PRINCIPALI, avanzamento, migliorE1rm, proponi, valoreAttuale } from '../traguardi';
import { daISO, giornoBreve, num, plurale, uid } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Conferma, Foglio } from '../componenti/Foglio';
import { Icona } from '../componenti/Icona';
import { Numero } from '../componenti/Numero';

const ICONE: Record<TipoTraguardo, string> = {
  peso: 'corpo', misura: 'corpo', massimale: 'trofeo', adone: 'corpo', ffmi: 'progressi', costanza: 'fiamma', proteine: 'fiamma',
};

export function formatoValore(t: Pick<Traguardo, 'tipo' | 'unita'>, v: number): string {
  if (t.tipo === 'adone') return v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (t.tipo === 'costanza') return `${Math.round(v)}`;
  if (t.tipo === 'proteine') return `${Math.round(v)} g`;
  return `${num(Math.round(v * 10) / 10)}${t.unita ? ` ${t.unita}` : ''}`;
}

function stimaData(t: Traguardo, attuale: number | undefined, s: Stato): string | null {
  if (t.tipo !== 'peso' || attuale == null) return null;
  const an = analizza(s.impostazioni.profilo, s.corpo);
  const v = an.andamento?.kgSettimana && an.andamento.kgSettimana > 0.02 ? an.andamento.kgSettimana : an.ritmo ? (an.ritmo.min + an.ritmo.max) / 2 : null;
  if (!v || v <= 0) return null;
  const settimane = (t.meta - attuale) / v;
  if (settimane <= 0) return null;
  return `al ritmo giusto: verso il ${giornoBreve(Date.now() + settimane * 7 * 86400000)}`;
}

export function Traguardi() {
  const s = useStato();
  const [proposte, setProposte] = useState<Traguardo[] | null>(null);
  const [nuovo, setNuovo] = useState(false);
  const [elimina, setElimina] = useState<Traguardo | null>(null);
  const attivi = s.traguardi.filter((t) => !t.raggiunto);
  const raggiunti = s.traguardi.filter((t) => t.raggiunto).sort((a, b) => (b.raggiunto ?? 0) - (a.raggiunto ?? 0));
  const media = attivi.length ? attivi.reduce((n, t) => n + avanzamento(t, valoreAttuale(t, s)), 0) / attivi.length : 0;
  const miglioramenti = useMemo(() => calcolaMiglioramenti(s), [s]);

  return (
    <div className="schermata">
      <header className="testata">
        <div>
          <small className="sopratitolo">{plurale(raggiunti.length, 'traguardo raggiunto', 'traguardi raggiunti')}</small>
          <h1>Obiettivi</h1>
        </div>
        <button className="tasto-icona accento" onClick={() => setNuovo(true)} aria-label="Nuovo obiettivo"><Icona nome="piu" /></button>
      </header>

      {attivi.length > 0 ? (
        <div className="eroe-obiettivi">
          <div className="anello-grande">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" className="anello-fondo" />
              <circle cx="60" cy="60" r="52" className="anello-pieno animato" pathLength={100} strokeDasharray={`${media * 100} 100`} transform="rotate(-90 60 60)" />
            </svg>
            <div><strong><Numero valore={media * 100} formato={(n) => `${Math.round(n)}%`} /></strong><small>in media</small></div>
          </div>
          <div className="eroe-obiettivi-testo">
            <strong>{plurale(attivi.length, 'obiettivo attivo', 'obiettivi attivi')}</strong>
            <span>Quando ne raggiungi uno te lo dico e ti propongo il passo successivo.</span>
            <button className="tasto piccolo" onClick={() => setProposte(proponi(s))}>Proponimene altri</button>
          </div>
        </div>
      ) : (
        <div className="carta-vuota eroe-profilo">
          <div className="icona-eroe"><Icona nome="trofeo" dim={34} /></div>
          <h2>I tuoi obiettivi</h2>
          <p>Li calcolo io dai tuoi dati: peso, misure, proporzioni, massimali e costanza. Più dati inserisci (profilo, misure, allenamenti), più sono precisi.</p>
          <button className="tasto primario grande" onClick={() => setProposte(proponi(s))}>Genera i miei obiettivi</button>
        </div>
      )}

      <ul className="lista obiettivi">
        {attivi.map((t, i) => {
          const v = valoreAttuale(t, s);
          const q = avanzamento(t, v);
          const data = stimaData(t, v, s);
          return (
            <li key={t.id} className="carta-obiettivo" style={{ animationDelay: `${i * 60}ms` }}>
              <div className="obiettivo-testa">
                <span className="icona-obiettivo"><Icona nome={ICONE[t.tipo]} dim={18} /></span>
                <strong>{t.titolo}</strong>
                <button className="tasto-icona piccolo" onClick={() => setElimina(t)} aria-label="Togli obiettivo"><Icona nome="chiudi" dim={16} /></button>
              </div>
              <div className="obiettivo-valori">
                <span className="attuale">{v != null ? formatoValore(t, v) : '—'}</span>
                <Icona nome="destra" dim={16} />
                <span className="meta">{formatoValore(t, t.meta)}</span>
              </div>
              <div className="obiettivo-barra"><span style={{ width: `${q * 100}%` }} /></div>
              <small className="obiettivo-nota">
                {v == null ? 'Mancano i dati per misurarlo' : q >= 1 ? 'Raggiunto!' : `Mancano ${formatoValore(t, t.meta - v)}${t.tipo === 'costanza' ? ' settimane' : ''}`}
                {data && ` · ${data}`}
              </small>
            </li>
          );
        })}
      </ul>

      {miglioramenti.length > 0 && (
        <section className="blocco">
          <h2 className="titolo-sezione">Da quando hai iniziato</h2>
          <div className="griglia-miglioramenti">
            {miglioramenti.map((m, i) => (
              <div key={m.nome} className="miglioramento" style={{ animationDelay: `${i * 50}ms` }}>
                <small>{m.nome}</small>
                <strong className={m.delta > 0 ? 'su' : m.delta < 0 ? 'giu-neutro' : ''}>{m.delta > 0 ? '+' : ''}{num(Math.round(m.delta * 10) / 10)} {m.unita}</strong>
                <span>{num(Math.round(m.da * 10) / 10)} → {num(Math.round(m.a * 10) / 10)} · dal {giornoBreve(m.dal)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {raggiunti.length > 0 && (
        <section className="blocco">
          <h2 className="titolo-sezione"><Icona nome="trofeo" dim={20} /> Traguardi raggiunti</h2>
          <ul className="linea-tempo">
            {raggiunti.map((t) => (
              <li key={t.id}>
                <span className="medaglia"><Icona nome="trofeo" dim={16} /></span>
                <div><strong>{t.titolo}: {formatoValore(t, t.meta)}</strong><small>{giornoBreve(t.raggiunto!)} · partito da {formatoValore(t, t.partenza)}</small></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {proposte && <FoglioProposte proposte={proposte} onChiudi={() => setProposte(null)} />}
      {nuovo && <NuovoObiettivo onChiudi={() => setNuovo(false)} />}
      {elimina && (
        <Conferma titolo="Togliere l'obiettivo?" si="Togli" pericolo testo={`«${elimina.titolo}» sparirà dalla lista.`}
          onNo={() => setElimina(null)} onSi={() => { eliminaTraguardo(elimina.id); setElimina(null); }} />
      )}
    </div>
  );
}

function FoglioProposte({ proposte, onChiudi }: { proposte: Traguardo[]; onChiudi: () => void }) {
  const [scelti, setScelti] = useState(() => new Set(proposte.map((p) => p.id)));
  const s = leggiStato();
  return (
    <Foglio titolo="Obiettivi proposti" onChiudi={onChiudi} alto piede={
      <button className="tasto primario largo" disabled={!scelti.size} onClick={() => {
        proposte.filter((p) => scelti.has(p.id)).forEach((p) => salvaTraguardo({ ...p, creato: Date.now() }));
        onChiudi();
      }}>Usa {plurale(scelti.size, 'obiettivo', 'obiettivi')}</button>
    }>
      {proposte.length === 0 && <p className="nota-tenue">Per ora non ho altro da proporti: aggiungi profilo, misure e qualche allenamento.</p>}
      {!s.impostazioni.profilo?.altezza && <p className="nota-tenue">Suggerimento: compila il profilo in Corpo → Analisi per avere anche FFMI e proporzioni.</p>}
      <ul className="lista">
        {proposte.map((p) => (
          <li key={p.id}>
            <label className={`proposta${scelti.has(p.id) ? ' scelta-on' : ''}`}>
              <input type="checkbox" checked={scelti.has(p.id)} onChange={(e) => {
                const n = new Set(scelti);
                if (e.target.checked) n.add(p.id); else n.delete(p.id);
                setScelti(n);
              }} />
              <span className="icona-obiettivo"><Icona nome={ICONE[p.tipo]} dim={18} /></span>
              <span className="proposta-testo"><strong>{p.titolo}</strong><small>{formatoValore(p, p.partenza)} → {formatoValore(p, p.meta)}</small></span>
            </label>
          </li>
        ))}
      </ul>
    </Foglio>
  );
}

function NuovoObiettivo({ onChiudi }: { onChiudi: () => void }) {
  const s = useStato();
  const [tipo, setTipo] = useState<'peso' | 'misura' | 'massimale'>('peso');
  const [chiave, setChiave] = useState<string>('braccio');
  const [meta, setMeta] = useState<number | null>(null);
  const esercizi = s.esercizi.filter((e) => migliorE1rm(e.id, s)).sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const titolo = tipo === 'peso' ? 'Peso' : tipo === 'misura' ? MISURE_CORPO.find((m) => m.chiave === chiave)?.nome ?? chiave : s.esercizi.find((e) => e.id === chiave)?.nome ?? '';
  const prova: Traguardo = { id: 'x', tipo, chiave: tipo === 'peso' ? undefined : chiave, titolo, unita: tipo === 'misura' ? 'cm' : 'kg', partenza: 0, meta: 0, creato: 0 };
  const attuale = valoreAttuale(prova, s);

  return (
    <Foglio titolo="Nuovo obiettivo" onChiudi={onChiudi} piede={
      <button className="tasto primario largo" disabled={!meta || attuale == null} onClick={() => {
        salvaTraguardo({ ...prova, id: uid(), partenza: attuale ?? 0, meta: meta!, creato: Date.now() });
        onChiudi();
      }}>Aggiungi</button>
    }>
      <div className="segmenti piccoli">
        <button className={tipo === 'peso' ? 'attivo' : ''} onClick={() => setTipo('peso')}>Peso</button>
        <button className={tipo === 'misura' ? 'attivo' : ''} onClick={() => { setTipo('misura'); setChiave('braccio'); }}>Misura</button>
        <button className={tipo === 'massimale' ? 'attivo' : ''} onClick={() => { setTipo('massimale'); setChiave(esercizi.find((e) => ALZATE_PRINCIPALI.includes(e.id))?.id ?? esercizi[0]?.id ?? ''); }}>Massimale</button>
      </div>
      {tipo === 'misura' && (
        <div className="chips a-capo">
          {MISURE_CORPO.map((m) => <button key={m.chiave} className={`chip${chiave === m.chiave ? ' attivo' : ''}`} onClick={() => setChiave(m.chiave as ChiaveMisura)}>{m.nome}</button>)}
        </div>
      )}
      {tipo === 'massimale' && (
        esercizi.length ? (
          <select className="campo" value={chiave} onChange={(e) => setChiave(e.target.value)}>
            {esercizi.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        ) : <p className="nota-tenue">Fai prima qualche allenamento: il massimale si calcola dalle tue serie.</p>
      )}
      <p className="nota-tenue">Adesso: <b>{attuale != null ? formatoValore(prova, attuale) : 'nessun dato'}</b>{tipo === 'massimale' && ' (massimale stimato)'}</p>
      <label className="campo-etichettato grande"><span>Obiettivo ({prova.unita})</span><CampoNumero valore={meta} onCambia={setMeta} /></label>
    </Foglio>
  );
}

interface Miglioramento { nome: string; da: number; a: number; delta: number; unita: string; dal: number }

function calcolaMiglioramenti(s: Stato): Miglioramento[] {
  const out: Miglioramento[] = [];
  const an = analizza(s.impostazioni.profilo, s.corpo);
  const voci: { k: ChiaveMisura; nome: string; unita: string }[] = [
    { k: 'peso', nome: 'Peso', unita: 'kg' },
    ...MISURE_CORPO.map((m) => ({ k: m.chiave, nome: m.nome, unita: 'cm' })),
  ];
  for (const v of voci) {
    const p = an.primo[v.k], u = an.ultimo[v.k];
    if (p && u && p.data !== u.data) out.push({ nome: v.nome, da: p.valore, a: u.valore, delta: u.valore - p.valore, unita: v.unita, dal: daISO(p.data).getTime() });
  }
  for (const id of ALZATE_PRINCIPALI) {
    const st = storicoEsercizio(id, s.allenamenti);
    if (st.length < 2) continue;
    const migliore = Math.max(...st.map((x) => x.migliorE1rm));
    out.push({ nome: s.esercizi.find((e) => e.id === id)?.nome ?? id, da: st[0].migliorE1rm, a: migliore, delta: migliore - st[0].migliorE1rm, unita: 'kg 1RM', dal: st[0].data });
  }
  return out;
}
