import { useEffect, useMemo, useState } from 'react';
import type { Allenamento, Esercizio, Serie, VoceAllenamento } from '../tipi';
import { aggiornaCarichiSchede, avvisa, eliminaAllenamento, nomeEsercizio, salvaAllenamento, useStato } from '../store';
import { ultimaVolta } from '../analisi';
import { avviaTimer, fermaTimer, sbloccaAudio } from '../timer';
import { durata, kg, orologio, plurale, quantoFa, serieValida, tonnellate, uid, vibra, volumeAllenamento } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Conferma, Foglio } from '../componenti/Foglio';
import { Icona } from '../componenti/Icona';
import { SceltaEsercizio } from '../componenti/SceltaEsercizio';
import { FoglioEsecuzione, Miniatura } from '../componenti/Esecuzione';

const RECUPERI = [30, 45, 60, 90, 120, 150, 180, 240];

function cronometro(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const due = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${due(m)}:${due(s)}` : `${due(m)}:${due(s)}`;
}

/** Arrotonda come i pesi veri: mezzo chilo sotto i 15 kg, 2,5 kg sopra. */
const carico = (x: number) => (x <= 15 ? Math.round(x * 2) / 2 : Math.round(x / 2.5) * 2.5);

/** Serie di riscaldamento in kg veri, calcolate dal carico di lavoro. */
function serieRiscaldamento(n: number, kgLavoro: number): { kg: number; reps: number }[] {
  const schema: [number, number][] = n >= 2 ? [[0.5, 8], [0.75, 4]] : [[0.6, 6]];
  return schema.map(([p, reps]) => ({ kg: Math.max(0, carico(kgLavoro * p)), reps }));
}

/** Tiene lo schermo acceso durante l'allenamento (dove iOS lo permette). */
function useSchermoAcceso(attivo: boolean) {
  useEffect(() => {
    if (!attivo || !('wakeLock' in navigator)) return;
    let blocco: WakeLockSentinel | null = null;
    const chiedi = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then((b) => { blocco = b; }).catch(() => {});
    };
    chiedi();
    document.addEventListener('visibilitychange', chiedi);
    return () => {
      document.removeEventListener('visibilitychange', chiedi);
      void blocco?.release().catch(() => {});
    };
  }, [attivo]);
}

export function SchermataAllenamento({ id, onChiudi, onFinito }: {
  id: string;
  onChiudi: () => void;
  onFinito: (id: string) => void;
}) {
  const { allenamenti, esercizi, impostazioni } = useStato();
  const a = allenamenti.find((x) => x.id === id);
  const [, setOra] = useState(0);
  const [aggiungi, setAggiungi] = useState(false);
  const [sostituisci, setSostituisci] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [termina, setTermina] = useState(false);
  const [annulla, setAnnulla] = useState(false);
  const [esecuzione, setEsecuzione] = useState<string | null>(null);

  useSchermoAcceso(impostazioni.schermoAcceso);
  useEffect(() => {
    const t = window.setInterval(() => setOra((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { if (!a) onChiudi(); }, [a, onChiudi]);
  if (!a) return null;

  const cambia = (fn: (a: Allenamento) => Allenamento) => salvaAllenamento(fn(a));
  const cambiaVoce = (voceId: string, fn: (v: VoceAllenamento) => VoceAllenamento) =>
    cambia((x) => ({ ...x, voci: x.voci.map((v) => (v.id === voceId ? fn(v) : v)) }));

  const aggiungiEsercizio = (e: Esercizio) => {
    const prima = ultimaVolta(e.id, allenamenti, a.id);
    const n = Math.max(prima?.serie.length ?? 3, 1);
    cambia((x) => ({
      ...x,
      voci: [...x.voci, {
        id: uid(), esercizioId: e.id, recupero: impostazioni.recupero,
        serie: Array.from({ length: n }, () => ({ kg: null, reps: null, fatta: false })),
      }],
    }));
    setAggiungi(false);
    setTimeout(() => document.querySelector('.voce:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const fatte = a.voci.reduce((n, v) => n + v.serie.filter((s) => s.fatta).length, 0);
  const totali = a.voci.reduce((n, v) => n + v.serie.length, 0);
  const voceMenu = a.voci.find((v) => v.id === menu);

  const chiudiAllenamento = (nota: string) => {
    const voci = a.voci
      .map((v) => ({ ...v, serie: v.serie.filter(serieValida) }))
      .filter((v) => v.serie.length > 0);
    const finito = { ...a, voci, fine: Date.now(), ...(nota.trim() ? { nota: nota.trim() } : {}) };
    salvaAllenamento(finito);
    aggiornaCarichiSchede(finito);
    fermaTimer();
    onFinito(a.id);
  };

  return (
    <div className="schermata allenamento">
      <header className="testata-allenamento">
        <button className="tasto-icona" onClick={onChiudi} aria-label="Riduci"><Icona nome="giu" /></button>
        <div className="titolo-allenamento">
          <strong>{a.nome}</strong>
          <small><span className="cronometro">{cronometro(Date.now() - a.inizio)}</span> · {fatte}/{totali} serie</small>
        </div>
        <button className="tasto primario piccolo" onClick={() => setTermina(true)}>Fine</button>
        <div className="avanzamento-voci" aria-hidden="true">
          {a.voci.map((v) => {
            const q = v.serie.length ? v.serie.filter((x) => x.fatta).length / v.serie.length : 0;
            return <span key={v.id} className={q >= 1 ? 'piena' : ''}><i style={{ width: `${q * 100}%` }} /></span>;
          })}
        </div>
      </header>

      <div className="contenuto">
        {a.voci.length === 0 && (
          <div className="vuoto">
            <Icona nome="piu" dim={32} />
            <p>Allenamento vuoto: aggiungi il primo esercizio.</p>
          </div>
        )}

        {a.voci.map((v) => (
          <BloccoEsercizio key={v.id} voce={v} allenamento={a}
            esercizio={esercizi.find((e) => e.id === v.esercizioId)}
            onCambia={(fn) => cambiaVoce(v.id, fn)}
            onMenu={() => setMenu(v.id)}
            onEsecuzione={() => setEsecuzione(v.esercizioId)} />
        ))}

        <button className="tasto largo tratteggiato" onClick={() => setAggiungi(true)}>
          <Icona nome="piu" /> Aggiungi esercizio
        </button>
        <button className="tasto-testo pericolo centrato" onClick={() => setAnnulla(true)}>Annulla allenamento</button>
      </div>

      {esecuzione && <FoglioEsecuzione esercizioId={esecuzione} onChiudi={() => setEsecuzione(null)} />}
      {aggiungi && <SceltaEsercizio onScegli={aggiungiEsercizio} onChiudi={() => setAggiungi(false)} />}

      {sostituisci && (
        <SceltaEsercizio titolo="Sostituisci con…" onChiudi={() => setSostituisci(null)} onScegli={(e) => {
          cambiaVoce(sostituisci, (v) => ({ ...v, esercizioId: e.id, serie: v.serie.map(() => ({ kg: null, reps: null, fatta: false })) }));
          setSostituisci(null);
        }} />
      )}

      {voceMenu && (
        <Foglio titolo={nomeEsercizio(voceMenu.esercizioId)} onChiudi={() => setMenu(null)}>
          <p className="etichetta-sezione">Recupero tra le serie</p>
          <div className="chips a-capo">
            {RECUPERI.map((r) => (
              <button key={r} className={`chip${voceMenu.recupero === r ? ' attivo' : ''}`}
                onClick={() => cambiaVoce(voceMenu.id, (v) => ({ ...v, recupero: r }))}>{orologio(r)}</button>
            ))}
          </div>
          <div className="menu-azioni">
            <button onClick={() => {
              const i = a.voci.findIndex((v) => v.id === voceMenu.id);
              if (i > 0) cambia((x) => { const voci = [...x.voci]; [voci[i - 1], voci[i]] = [voci[i], voci[i - 1]]; return { ...x, voci }; });
            }}><Icona nome="su" /> Sposta su</button>
            <button onClick={() => {
              const i = a.voci.findIndex((v) => v.id === voceMenu.id);
              if (i < a.voci.length - 1) cambia((x) => { const voci = [...x.voci]; [voci[i + 1], voci[i]] = [voci[i], voci[i + 1]]; return { ...x, voci }; });
            }}><Icona nome="giu" /> Sposta giù</button>
            <button onClick={() => { setSostituisci(voceMenu.id); setMenu(null); }}><Icona nome="ripeti" /> Sostituisci esercizio</button>
            <button className="pericolo" onClick={() => {
              cambia((x) => ({ ...x, voci: x.voci.filter((v) => v.id !== voceMenu.id) }));
              setMenu(null);
            }}><Icona nome="cestino" /> Togli dall'allenamento</button>
          </div>
        </Foglio>
      )}

      {termina && <FinestraFine a={a} onChiudi={() => setTermina(false)} onSalva={chiudiAllenamento}
        onElimina={() => { eliminaAllenamento(a.id); fermaTimer(); onChiudi(); }} />}

      {annulla && (
        <Conferma titolo="Annullare l'allenamento?" si="Annulla allenamento" pericolo
          testo="Le serie segnate finora verranno cancellate."
          onNo={() => setAnnulla(false)}
          onSi={() => { eliminaAllenamento(a.id); fermaTimer(); onChiudi(); }} />
      )}
    </div>
  );
}

function suggerimento(obiettivo: string | undefined, prima: Serie[] | undefined, libero?: boolean): string | null {
  if (!obiettivo || !prima?.length) return null;
  const numeri = obiettivo.match(/\d+/g)?.map(Number);
  if (!numeri?.length) return null;
  const alto = Math.max(...numeri);
  if (!prima.every((s) => (s.reps ?? 0) >= alto)) return null;
  const maxKg = Math.max(...prima.map((s) => s.kg ?? 0));
  if (libero && !maxKg) return `L'ultima volta hai fatto ${alto}+ ripetizioni in tutte le serie: prova ad aggiungere peso o ripetizioni.`;
  return `L'ultima volta hai chiuso tutte le serie a ${alto}+: prova ${kg(maxKg + 2.5)} kg.`;
}

function BloccoEsercizio({ voce, esercizio, allenamento, onCambia, onMenu, onEsecuzione }: {
  voce: VoceAllenamento;
  esercizio: Esercizio | undefined;
  allenamento: Allenamento;
  onCambia: (fn: (v: VoceAllenamento) => VoceAllenamento) => void;
  onMenu: () => void;
  onEsecuzione: () => void;
}) {
  const { allenamenti } = useStato();
  const prima = useMemo(() => ultimaVolta(voce.esercizioId, allenamenti, allenamento.id),
    // Ricalcola solo se cambia la lista degli allenamenti finiti, non a ogni serie segnata.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voce.esercizioId, allenamenti.filter((x) => x.fine).length]);
  const consiglio = suggerimento(voce.obiettivo, prima?.serie, esercizio?.corpoLibero);
  const libero = esercizio?.corpoLibero;
  // Carico di lavoro: quello scritto nella prima serie, poi l'ultima volta, poi quello della scheda.
  const lavoro = voce.serie[0]?.kg ?? prima?.serie[0]?.kg ?? voce.kg ?? null;
  const riscaldi = voce.riscaldamento && lavoro ? serieRiscaldamento(voce.riscaldamento, lavoro) : [];
  const completa = voce.serie.length > 0 && voce.serie.every((x) => x.fatta);
  const perLato = /per lato/.test(voce.nota ?? '');
  const spuntaRiscaldo = (i: number) => {
    sbloccaAudio();
    vibra(15);
    onCambia((v) => {
      const f = [...(v.riscFatte ?? [])];
      f[i] = !f[i];
      return { ...v, riscFatte: f };
    });
  };

  const cambiaSerie = (i: number, parte: Partial<Serie>) =>
    onCambia((v) => ({ ...v, serie: v.serie.map((s, j) => (j === i ? { ...s, ...parte } : s)) }));

  const spunta = (i: number) => {
    sbloccaAudio();
    const s = voce.serie[i];
    if (s.fatta) { cambiaSerie(i, { fatta: false }); return; }
    const p = prima?.serie[i] ?? prima?.serie[prima.serie.length - 1];
    // Valori della serie sopra o, se mancano, quelli dell'ultima volta.
    const sopra = voce.serie.slice(0, i).reverse().find((x) => x.fatta);
    const kgFinale = s.kg ?? sopra?.kg ?? p?.kg ?? voce.kg ?? (libero ? 0 : null);
    const repsFinale = s.reps ?? sopra?.reps ?? p?.reps ?? null;
    if (repsFinale == null || repsFinale <= 0) { avvisa('Scrivi quante ripetizioni hai fatto'); return; }
    if (kgFinale == null) { avvisa('Scrivi i kg'); return; }
    cambiaSerie(i, { kg: kgFinale, reps: repsFinale, fatta: true });
    vibra(25);
    const ultima = voce.serie.every((x, j) => j === i || x.fatta)
      && allenamento.voci[allenamento.voci.length - 1].id === voce.id;
    if (!ultima) avviaTimer(voce.recupero, esercizio?.nome);
  };

  return (
    <section className={`voce${completa ? ' completa' : ''}`}>
      <header className="voce-testa">
        <button className="voce-omino" onClick={onEsecuzione} aria-label="Guarda come si esegue">
          <Miniatura esercizioId={voce.esercizioId} />
          <span className="play-mini"><Icona nome="play" dim={10} /></span>
        </button>
        <div className="voce-titolo">
          <h3 onClick={onEsecuzione}>{esercizio?.nome ?? 'Esercizio eliminato'}</h3>
          <div className="voce-chip">
            {voce.obiettivo && <span>{voce.obiettivo} rip</span>}
            <span><Icona nome="orologio" dim={11} /> {orologio(voce.recupero)}</span>
            {voce.kg != null && <span className="accento">{kg(voce.kg)} kg{perLato ? ' per lato' : ''}</span>}
            {prima && <span className="tenue">{quantoFa(prima.data)}</span>}
          </div>
        </div>
        <button className="tasto-icona piccolo menu" onClick={onMenu} aria-label="Opzioni esercizio"><Icona nome="altro" /></button>
        {completa && <span className="bollino-fatto"><Icona nome="spunta" dim={14} spessore={3} /></span>}
      </header>
      {voce.nota && !perLato && <p className="nota-voce">{voce.nota}</p>}
      {voce.nota && perLato && voce.nota.replace(/\s*·?\s*kg per lato/, '') && <p className="nota-voce">{voce.nota.replace(/\s*·?\s*kg per lato/, '')}</p>}
      {consiglio && <p className="consiglio">{consiglio}</p>}
      {!!voce.riscaldamento && !lavoro && (
        <p className="riscaldamento"><Icona nome="fiamma" dim={14} /> Scrivi i kg della prima serie: ti calcolo io le serie di riscaldamento.</p>
      )}

      <div className="tabella-serie">
        <div className="riga-serie intestazione">
          <span>Serie</span><span>Prima</span><span>{libero ? '+kg' : 'kg'}</span><span>Ripet.</span><span />
        </div>
        {riscaldi.length > 0 && <div className="sezione-serie riscaldo"><Icona nome="fiamma" dim={12} /> Riscaldamento · leggero, non conta</div>}
        {riscaldi.map((r, i) => {
          const fatto = !!voce.riscFatte?.[i];
          return (
            <div key={`r${i}`} className={`riga-serie riscaldo${fatto ? ' fatta' : ''}`}>
              <span className="numero-serie r">R{riscaldi.length > 1 ? i + 1 : ''}</span>
              <span className="prima">riscaldo</span>
              <span className="valore-fisso">{kg(r.kg)}</span>
              <span className="valore-fisso">{r.reps}</span>
              <button className={`spunta riscaldo${fatto ? ' attiva' : ''}`} onClick={() => spuntaRiscaldo(i)}
                aria-label={`Riscaldamento ${i + 1}: ${kg(r.kg)} kg per ${r.reps}`}>
                <Icona nome="spunta" dim={17} spessore={2.6} />
              </button>
            </div>
          );
        })}
        <div className="sezione-serie allenanti">
          Serie allenanti · {voce.serie.length} × {voce.obiettivo ?? '—'}{voce.kg != null ? ` · ${kg(voce.kg)} kg${perLato ? ' per lato' : ''}` : ''}
        </div>
        {voce.serie.map((s, i) => {
          const p = prima?.serie[i];
          const sopra = voce.serie.slice(0, i).reverse().find((x) => x.fatta);
          const segnoKg = sopra?.kg ?? p?.kg ?? voce.kg;
          const segnoReps = sopra?.reps ?? p?.reps;
          return (
            <div key={i} className={`riga-serie${s.fatta ? ' fatta' : ''}`}>
              <span className="numero-serie">{i + 1}</span>
              <span className="prima">{p ? `${kg(p.kg ?? 0)}×${p.reps}` : '—'}</span>
              <CampoNumero className="campo-serie" etichetta={`kg serie ${i + 1}`} valore={s.kg}
                segnaposto={segnoKg != null ? kg(segnoKg) : libero ? '0' : 'kg'}
                onCambia={(n) => cambiaSerie(i, { kg: n })} />
              <CampoNumero className="campo-serie" intero etichetta={`ripetizioni serie ${i + 1}`} valore={s.reps}
                segnaposto={segnoReps != null ? String(segnoReps) : voce.obiettivo?.match(/\d+/)?.[0] ?? '—'}
                onCambia={(n) => cambiaSerie(i, { reps: n == null ? null : Math.round(n) })} />
              <button className={`spunta${s.fatta ? ' attiva' : ''}`} onClick={() => spunta(i)}
                aria-label={s.fatta ? `Serie ${i + 1} fatta, tocca per annullare` : `Segna serie ${i + 1} come fatta`}>
                <Icona nome="spunta" dim={20} spessore={2.6} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="voce-piede">
        <button className="tasto-testo" onClick={() => onCambia((v) => ({ ...v, serie: [...v.serie, { kg: null, reps: null, fatta: false }] }))}>
          <Icona nome="piu" dim={18} /> Serie
        </button>
        {voce.serie.length > 1 && (
          <button className="tasto-testo tenue" onClick={() => onCambia((v) => ({ ...v, serie: v.serie.slice(0, -1) }))}>
            Togli l'ultima
          </button>
        )}
      </div>
    </section>
  );
}

function FinestraFine({ a, onChiudi, onSalva, onElimina }: {
  a: Allenamento;
  onChiudi: () => void;
  onSalva: (nota: string) => void;
  onElimina: () => void;
}) {
  const [nota, setNota] = useState(a.nota ?? '');
  const fatte = a.voci.reduce((n, v) => n + v.serie.filter(serieValida).length, 0);
  const mancano = a.voci.reduce((n, v) => n + v.serie.filter((s) => !s.fatta).length, 0);

  if (fatte === 0) {
    return (
      <Conferma titolo="Nessuna serie segnata" si="Elimina allenamento" pericolo
        testo="Non hai ancora spuntato nessuna serie. Vuoi eliminare questo allenamento?"
        onNo={onChiudi} onSi={onElimina} />
    );
  }
  return (
    <Foglio titolo="Finire l'allenamento?" onChiudi={onChiudi} piede={
      <div className="riga-tasti">
        <button className="tasto" onClick={onChiudi}>Continua</button>
        <button className="tasto primario" onClick={() => onSalva(nota)}>Salva</button>
      </div>
    }>
      <div className="mini-statistiche">
        <div><strong>{durata(Date.now() - a.inizio)}</strong><small>durata</small></div>
        <div><strong>{fatte}</strong><small>serie</small></div>
        <div><strong>{tonnellate(volumeAllenamento(a))}</strong><small>volume</small></div>
      </div>
      {mancano > 0 && <p className="nota-tenue">{plurale(mancano, 'serie non spuntata verrà tolta', 'serie non spuntate verranno tolte')}.</p>}
      <label className="campo-etichettato">
        <span>Nota (facoltativa)</span>
        <textarea className="campo" rows={3} placeholder="Come è andata? Dolori, sensazioni, cosa cambiare…"
          value={nota} onChange={(e) => setNota(e.target.value)} />
      </label>
    </Foglio>
  );
}
