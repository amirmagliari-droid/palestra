import { useEffect, useMemo, useState } from 'react';
import type { Foto, Misura } from '../tipi';
import * as db from '../db';
import { avvisa, eliminaMisura, salvaMisura, useStato } from '../store';
import { mediaMobile } from '../analisi';
import { daISO, giorno, giornoBreve, kg, num, oggiISO, uid } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Conferma, Foglio } from '../componenti/Foglio';
import { GraficoLinea } from '../componenti/Grafico';
import { Icona } from '../componenti/Icona';
import { analizza, MISURE_CORPO } from '../fisico';
import { Fisico } from './Fisico';

type Vista = 'analisi' | 'misure' | 'cibo' | 'foto';
const MISURE: { chiave: keyof Misura; nome: string; aiuto?: string }[] = MISURE_CORPO;

export function Corpo() {
  const [vista, setVista] = useState<Vista>('analisi');
  const [registra, setRegistra] = useState(false);
  const { corpo } = useStato();
  return (
    <div className="schermata">
      <header className="testata">
        <div>
          <small className="sopratitolo">Analisi, misure, alimentazione</small>
          <h1>Corpo</h1>
        </div>
      </header>
      <div className="segmenti" role="tablist">
        {(['analisi', 'misure', 'cibo', 'foto'] as Vista[]).map((v) => (
          <button key={v} className={vista === v ? 'attivo' : ''} onClick={() => setVista(v)}>
            {{ analisi: 'Analisi', misure: 'Misure', cibo: 'Cibo', foto: 'Foto' }[v]}
          </button>
        ))}
      </div>
      <div key={vista} className="vista-entra">
        {vista === 'analisi' && <Fisico onMisure={() => setRegistra(true)} />}
        {vista === 'misure' && <PesoMisure />}
        {vista === 'cibo' && <Cibo />}
        {vista === 'foto' && <Fotografie />}
      </div>
      {registra && <EditorMisura iniziale={corpo.find((m) => m.id === oggiISO()) ?? { id: oggiISO(), data: oggiISO() }} onChiudi={() => setRegistra(false)} />}
    </div>
  );
}

function PesoMisure() {
  const { corpo } = useStato();
  const [modifica, setModifica] = useState<Misura | null>(null);
  const pesi = useMemo(() => corpo.filter((m) => m.peso != null).map((m) => ({ x: daISO(m.data).getTime(), y: m.peso! })).reverse(), [corpo]);
  const ultimo = pesi[pesi.length - 1];
  const fa30 = pesi.filter((p) => p.x <= Date.now() - 28 * 86400000).pop();
  const conMisure = corpo.filter((m) => MISURE.some((x) => m[x.chiave] != null));
  const oggi = corpo.find((m) => m.id === oggiISO());

  return (
    <>
      <div className="carta peso-carta">
        <div className="peso-cima">
          <div>
            <small>Peso</small>
            <strong>{ultimo ? `${kg(ultimo.y)} kg` : '—'}</strong>
            {ultimo && fa30 && (
              <span className="variazione">
                {ultimo.y - fa30.y > 0 ? '+' : ''}{num(ultimo.y - fa30.y)} kg in un mese
              </span>
            )}
          </div>
          <button className="tasto primario" onClick={() => setModifica(oggi ?? { id: oggiISO(), data: oggiISO() })}>
            <Icona nome="piu" dim={18} /> Registra
          </button>
        </div>
        {pesi.length > 0 ? (
          <GraficoLinea punti={pesi} formato={num} media={pesi.length >= 5 ? mediaMobile(pesi, 7) : undefined} />
        ) : (
          <p className="nota-tenue">Pesati al mattino, a digiuno, sempre alle stesse condizioni: il grafico mostrerà anche la media di 7 giorni.</p>
        )}
      </div>

      {conMisure.length > 0 && (
        <section className="blocco">
          <h2 className="titolo-sezione">Misure (cm)</h2>
          <div className="tabella-misure scorre">
            <div className="riga-misure intestazione"><span /> {MISURE.map((m) => <span key={m.chiave}>{m.nome}</span>)}</div>
            {conMisure.slice(0, 8).map((m) => (
              <button key={m.id} className="riga-misure" onClick={() => setModifica(m)}>
                <span>{giornoBreve(daISO(m.data))}</span>
                {MISURE.map((x) => <span key={x.chiave}>{m[x.chiave] != null ? num(m[x.chiave] as number) : '·'}</span>)}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="blocco">
        <h2 className="titolo-sezione">Diario</h2>
        {corpo.length === 0 && <p className="nota-tenue">Ancora niente: tocca «Registra».</p>}
        <ul className="lista">
          {corpo.slice(0, 30).map((m) => (
            <li key={m.id}>
              <button className="riga-storico" onClick={() => setModifica(m)}>
                <span className="giorno-storico">{giorno(daISO(m.data))}</span>
                <span className="corpo-storico">
                  <strong>{m.peso != null ? `${kg(m.peso)} kg` : 'Senza peso'}</strong>
                  <small>{[
                    MISURE.filter((x) => m[x.chiave] != null).map((x) => `${x.nome.toLowerCase()} ${num(m[x.chiave] as number)}`).join(', '),
                    m.kcal ? `${m.kcal} kcal` : '',
                    m.proteine ? `${m.proteine} g proteine` : '',
                  ].filter(Boolean).join(' · ') || '—'}</small>
                </span>
                <Icona nome="matita" dim={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {modifica && <EditorMisura iniziale={modifica} onChiudi={() => setModifica(null)} />}
    </>
  );
}

function EditorMisura({ iniziale, onChiudi }: { iniziale: Misura; onChiudi: () => void }) {
  const { corpo } = useStato();
  const [m, setM] = useState<Misura>(iniziale);
  const [elimina, setElimina] = useState(false);
  const esiste = corpo.some((x) => x.id === iniziale.id);
  const imposta = (chiave: keyof Misura, n: number | null) => {
    const copia = { ...m } as Record<string, unknown>;
    if (n == null) delete copia[chiave]; else copia[chiave] = n;
    setM(copia as unknown as Misura);
  };
  const salva = () => {
    // Se cambi la data e quel giorno esiste già, unisci i dati.
    const altro = corpo.find((x) => x.id === m.data && x.id !== iniziale.id);
    if (m.data !== iniziale.id) eliminaMisura(iniziale.id);
    salvaMisura({ ...(altro ?? {}), ...m, id: m.data });
    onChiudi();
  };

  return (
    <Foglio titolo={esiste ? 'Modifica' : 'Registra'} onChiudi={onChiudi} alto piede={
      <div className="riga-tasti">
        {esiste && <button className="tasto" onClick={() => setElimina(true)} aria-label="Elimina"><Icona nome="cestino" /></button>}
        <button className="tasto primario" onClick={salva}>Salva</button>
      </div>
    }>
      <label className="campo-etichettato">
        <span>Giorno</span>
        <input className="campo" type="date" value={m.data} max={oggiISO()} onChange={(e) => e.target.value && setM({ ...m, data: e.target.value })} />
      </label>
      <label className="campo-etichettato grande">
        <span>Peso (kg)</span>
        <CampoNumero valore={m.peso} onCambia={(n) => imposta('peso', n)} segnaposto="es. 75,4" />
      </label>
      <p className="etichetta-sezione">Misure in cm (facoltative)</p>
      <p className="nota-tenue">Al mattino, prima di allenarti, metro aderente ma senza stringere. Tocca il nome per sapere dove misurare.</p>
      <div className="griglia-campi">
        {MISURE.map((x) => (
          <label key={x.chiave} className="campo-etichettato" title={x.aiuto}>
            <span>{x.nome}</span>
            <CampoNumero valore={m[x.chiave] as number | undefined} onCambia={(n) => imposta(x.chiave, n)} />
            {x.aiuto && <small className="aiuto-misura">{x.aiuto}</small>}
          </label>
        ))}
      </div>
      <label className="campo-etichettato"><span>Grasso corporeo % (se lo conosci: plicometro, bilancia…)</span>
        <CampoNumero valore={m.bf} onCambia={(n) => imposta('bf', n)} /></label>
      <p className="etichetta-sezione">Alimentazione del giorno (facoltativa)</p>
      <div className="griglia-campi">
        <label className="campo-etichettato"><span>Calorie</span>
          <CampoNumero intero valore={m.kcal} onCambia={(n) => imposta('kcal', n == null ? null : Math.round(n))} /></label>
        <label className="campo-etichettato"><span>Proteine (g)</span>
          <CampoNumero intero valore={m.proteine} onCambia={(n) => imposta('proteine', n == null ? null : Math.round(n))} /></label>
      </div>
      {elimina && (
        <Conferma titolo="Eliminare questo giorno?" si="Elimina" pericolo testo="Peso, misure e alimentazione di questo giorno verranno cancellati."
          onNo={() => setElimina(false)} onSi={() => { eliminaMisura(iniziale.id); onChiudi(); }} />
      )}
    </Foglio>
  );
}

function Cibo() {
  const { corpo, impostazioni } = useStato();
  const [kcal, setKcal] = useState<number | null>(null);
  const [prot, setProt] = useState<number | null>(null);
  const oggi = corpo.find((m) => m.id === oggiISO());
  const an = useMemo(() => analizza(impostazioni.profilo, corpo), [impostazioni.profilo, corpo]);
  const auto = (impostazioni.nutrizioneAuto ?? true) && an.kcal != null;
  const obK = auto ? an.kcal : impostazioni.obiettivoKcal;
  const obP = auto ? an.proteine : impostazioni.obiettivoProteine;
  const ultimi = corpo.filter((m) => m.kcal || m.proteine).slice(0, 14);

  const aggiungi = () => {
    if (!kcal && !prot) { avvisa('Scrivi calorie o proteine'); return; }
    const base: Misura = oggi ?? { id: oggiISO(), data: oggiISO() };
    salvaMisura({ ...base, kcal: (base.kcal ?? 0) + Math.round(kcal ?? 0), proteine: (base.proteine ?? 0) + Math.round(prot ?? 0) });
    setKcal(null); setProt(null);
    avvisa('Aggiunto a oggi');
  };

  const Anello = ({ valore, obiettivo, nome, unita }: { valore: number; obiettivo?: number; nome: string; unita: string }) => {
    const q = obiettivo ? Math.min(1, valore / obiettivo) : 0;
    const c = 2 * Math.PI * 42;
    return (
      <div className="anello">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="42" className="anello-fondo" />
          {obiettivo ? <circle cx="50" cy="50" r="42" className="anello-pieno" strokeDasharray={`${q * c} ${c}`} transform="rotate(-90 50 50)" /> : null}
        </svg>
        <div><strong>{valore}</strong><small>{obiettivo ? `di ${obiettivo} ${unita}` : unita}</small><span>{nome}</span></div>
      </div>
    );
  };

  return (
    <>
      <div className="carta">
        <div className="anelli">
          <Anello valore={oggi?.kcal ?? 0} obiettivo={obK} nome="Calorie" unita="kcal" />
          <Anello valore={oggi?.proteine ?? 0} obiettivo={obP} nome="Proteine" unita="g" />
        </div>
        {auto && <p className="nota-tenue centrato">Obiettivi calcolati dal tuo profilo per crescere pulito.</p>}
        {(!obK || !obP) && <p className="nota-tenue centrato">Compila il profilo in «Analisi» e calcolo io calorie e proteine.</p>}
        <p className="etichetta-sezione">Aggiungi un pasto</p>
        <div className="riga-pasto">
          <CampoNumero intero valore={kcal} onCambia={setKcal} segnaposto="kcal" etichetta="Calorie del pasto" />
          <CampoNumero intero valore={prot} onCambia={setProt} segnaposto="proteine g" etichetta="Proteine del pasto" />
          <button className="tasto primario" onClick={aggiungi} aria-label="Aggiungi"><Icona nome="piu" /></button>
        </div>
      </div>
      <section className="blocco">
        <h2 className="titolo-sezione">Ultimi giorni</h2>
        {ultimi.length === 0 && <p className="nota-tenue">Ancora niente. Per correggere un giorno vai su «Peso e misure» e toccalo nel diario.</p>}
        <div className="barre-orizzontali">
          {ultimi.map((m) => (
            <div key={m.id} className="barra-o">
              <span>{giornoBreve(daISO(m.data))}</span>
              <div><i style={{ width: `${Math.min(100, ((m.kcal ?? 0) / (obK || Math.max(...ultimi.map((x) => x.kcal ?? 0), 1))) * 100)}%` }} /></div>
              <strong>{m.kcal ?? 0}<small> kcal · {m.proteine ?? 0} g</small></strong>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** Riduce la foto (max 1280 px, JPEG) per non riempire la memoria del telefono. */
async function riduci(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ko(new Error('Immagine non leggibile'));
      i.src = url;
    });
    const scala = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scala);
    c.height = Math.round(img.naturalHeight * scala);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Fotografie() {
  const [foto, setFoto] = useState<Foto[] | null>(null);
  const [aperta, setAperta] = useState<number | null>(null);
  const [elimina, setElimina] = useState(false);
  const [confronto, setConfronto] = useState(false);

  const ricarica = () => db.tutti<Foto>('foto').then((f) => setFoto(f.sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id))));
  useEffect(() => { void ricarica(); }, []);

  const aggiungi = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      for (const f of Array.from(files)) {
        const nuova: Foto = { id: uid(), data: oggiISO(), immagine: await riduci(f) };
        await db.salva('foto', nuova);
      }
      await ricarica();
      avvisa(files.length > 1 ? `${files.length} foto aggiunte` : 'Foto aggiunta');
    } catch (e) {
      avvisa(`Foto non salvata: ${(e as Error).message}`, true);
    }
  };

  if (!foto) return null;
  const f = aperta != null ? foto[aperta] : null;
  const vecchia = foto[foto.length - 1];

  return (
    <>
      <div className="riga-tasti">
        <label className="tasto primario">
          <Icona nome="foto" dim={18} /> Aggiungi foto
          <input type="file" accept="image/*" multiple hidden onChange={(e) => { void aggiungi(e.target.files); e.target.value = ''; }} />
        </label>
        {foto.length >= 2 && <button className="tasto" onClick={() => setConfronto(true)}>Prima / adesso</button>}
      </div>
      <p className="nota-tenue">Stessa luce, stessa posa, stessa distanza: così i cambiamenti si vedono davvero. Le foto restano solo sul telefono.</p>
      {foto.length === 0 && <div className="vuoto"><Icona nome="foto" dim={36} /><p>Nessuna foto dei progressi.</p></div>}
      <div className="griglia-foto">
        {foto.map((x, i) => (
          <button key={x.id} onClick={() => setAperta(i)}>
            <img src={x.immagine} alt={`Foto del ${giorno(daISO(x.data))}`} loading="lazy" />
            <span>{giornoBreve(daISO(x.data))}</span>
          </button>
        ))}
      </div>

      {f && (
        <div className="visore" onClick={() => setAperta(null)}>
          <img src={f.immagine} alt="" onClick={(e) => e.stopPropagation()} />
          <div className="visore-barra" onClick={(e) => e.stopPropagation()}>
            <button className="tasto-icona" disabled={aperta === foto.length - 1} onClick={() => setAperta(aperta! + 1)} aria-label="Più vecchia"><Icona nome="sinistra" /></button>
            <span>{giorno(daISO(f.data))}</span>
            <button className="tasto-icona" disabled={aperta === 0} onClick={() => setAperta(aperta! - 1)} aria-label="Più recente"><Icona nome="destra" /></button>
            <button className="tasto-icona" onClick={() => setElimina(true)} aria-label="Elimina foto"><Icona nome="cestino" /></button>
            <button className="tasto-icona" onClick={() => setAperta(null)} aria-label="Chiudi"><Icona nome="chiudi" /></button>
          </div>
        </div>
      )}
      {confronto && (
        <div className="visore" onClick={() => setConfronto(false)}>
          <div className="confronto">
            <figure><img src={vecchia.immagine} alt="" /><figcaption>{giornoBreve(daISO(vecchia.data))}</figcaption></figure>
            <figure><img src={foto[0].immagine} alt="" /><figcaption>{giornoBreve(daISO(foto[0].data))}</figcaption></figure>
          </div>
        </div>
      )}
      {elimina && f && (
        <Conferma titolo="Eliminare la foto?" si="Elimina" pericolo testo="Non si può annullare (a meno che tu abbia un backup)."
          onNo={() => setElimina(false)}
          onSi={async () => { await db.elimina('foto', f.id); setElimina(false); setAperta(null); await ricarica(); }} />
      )}
    </>
  );
}
