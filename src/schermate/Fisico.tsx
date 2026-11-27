import { useMemo, useState } from 'react';
import type { Obiettivo, Profilo } from '../tipi';
import { salvaImpostazioni, useStato } from '../store';
import { analizza, proiezione, RITMO, type Analisi, type Giudizio } from '../fisico';
import { daISO, kg, num, plurale } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Foglio } from '../componenti/Foglio';
import { GraficoLinea } from '../componenti/Grafico';
import { Icona } from '../componenti/Icona';
import { Numero } from '../componenti/Numero';

const OBIETTIVI: { id: Obiettivo; nome: string; desc: string }[] = [
  { id: 'pulito', nome: 'Crescere pulito', desc: '+0,25–0,5% del peso a settimana' },
  { id: 'veloce', nome: 'Crescere veloce', desc: '+0,5–0,8% a settimana' },
  { id: 'ricomposizione', nome: 'Ricomposizione', desc: 'Peso stabile, più muscolo' },
];

const uno = (n: number) => num(Math.round(n * 10) / 10);
const due = (n: number) => n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Livello({ g }: { g?: Giudizio }) {
  if (!g) return null;
  return <span className={`livello l${g.livello}`}>{g.testo}</span>;
}

/** Barra con una scala e un segnaposto (es. FFMI 16 → 26). */
function Scala({ valore, min, max, ideale, etichette }: { valore: number; min: number; max: number; ideale?: number; etichette: [string, string] }) {
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;
  return (
    <div className="scala">
      <div className="scala-binario">
        <div className="scala-pieno" style={{ width: pos(valore) }} />
        {ideale != null && <div className="scala-ideale" style={{ left: pos(ideale) }} />}
        <div className="scala-punto" style={{ left: pos(valore) }} />
      </div>
      <div className="scala-etichette"><span>{etichette[0]}</span><span>{etichette[1]}</span></div>
    </div>
  );
}

function consigli(a: Analisi, p: Profilo): string[] {
  const out: string[] = [];
  if (a.bmi != null && a.bmi < 18.5 && (a.bf ?? 20) < 14) {
    out.push('Sei magro e già definito: per crescere il limite è il cibo, non l\'allenamento. Mangia ogni giorno le calorie indicate qui sotto, anche quando non hai fame.');
  }
  if (a.bf != null && a.bf <= 13 && p.obiettivo !== 'ricomposizione') {
    out.push('Con un grasso basso come il tuo puoi permetterti una crescita costante: se superi il 15% di grasso, rallenta il surplus.');
  }
  if (a.adone != null && a.adone >= 1.5) out.push(`Il rapporto spalle/vita è ${due(a.adone)}: hai già una bella forma a V. Alzate laterali e lat machine la spingono verso 1,618.`);
  if (a.ffmiNorm != null && a.ffmiNorm < 20) out.push('Il tuo FFMI dice che hai tantissimo margine: nei primi anni si possono mettere 0,5–1 kg di muscolo al mese con cibo e costanza.');
  if (a.potenziale && a.potenziale.raggiunto < 0.8) out.push(`Hai raggiunto circa il ${Math.round(a.potenziale.raggiunto * 100)}% del tuo potenziale naturale stimato: la strada è lunga e bella.`);
  out.push('Allena anche le gambe: sono metà dei tuoi muscoli e alzano gli ormoni anabolici dell\'allenamento. Il programma Upper/Lower le contiene già.');
  out.push('Dormi 7–9 ore: è lì che il muscolo cresce davvero.');
  return out;
}

export function Fisico({ onMisure }: { onMisure: () => void }) {
  const { impostazioni, corpo } = useStato();
  const profilo = impostazioni.profilo;
  const [modifica, setModifica] = useState(false);
  const a = useMemo(() => analizza(profilo, corpo), [profilo, corpo]);

  if (!profilo?.altezza || !profilo.eta) {
    return (
      <>
        <div className="carta-vuota eroe-profilo">
          <div className="icona-eroe"><Icona nome="corpo" dim={34} /></div>
          <h2>Crea il tuo profilo</h2>
          <p>Età, altezza, polso e caviglia: con questi dati e le tue misure calcolo composizione corporea, proporzioni, potenziale muscolare e quante calorie ti servono per crescere.</p>
          <button className="tasto primario grande" onClick={() => setModifica(true)}>Inizia</button>
        </div>
        {modifica && <EditorProfilo onChiudi={() => setModifica(false)} />}
      </>
    );
  }

  const pesi = corpo.filter((m) => m.peso != null).map((m) => ({ x: daISO(m.data).getTime(), y: m.peso! })).sort((x, y) => x.x - y.x);
  const fascia = a.peso && a.ritmo ? proiezione(a.peso, a.ritmo, 12) : undefined;
  const mancaMisure = !a.ultimo.vita || !a.ultimo.collo || !a.ultimo.spalle;

  return (
    <>
      <div className="eroe-fisico">
        <div className="eroe-alto">
          <div>
            <small>Peso</small>
            <strong className="grande">{a.peso ? <><Numero valore={a.peso} formato={uno} /> <em>kg</em></> : '—'}</strong>
          </div>
          <div className="eroe-dati">
            <span><b>{profilo.altezza}</b> cm</span>
            <span><b>{profilo.eta}</b> anni</span>
            <button className="tasto-icona piccolo" onClick={() => setModifica(true)} aria-label="Modifica profilo"><Icona nome="matita" dim={16} /></button>
          </div>
        </div>
        {a.magra != null && a.grasso != null && a.peso && (
          <div className="composizione">
            <div className="composizione-barra">
              <span className="magra" style={{ width: `${(a.magra / a.peso) * 100}%` }} />
              <span className="grassa" style={{ width: `${(a.grasso / a.peso) * 100}%` }} />
            </div>
            <div className="composizione-legenda">
              <span><i className="magra" /> Massa magra <b>{uno(a.magra)} kg</b></span>
              <span><i className="grassa" /> Grasso <b>{uno(a.grasso)} kg</b></span>
            </div>
          </div>
        )}
      </div>

      {mancaMisure && (
        <button className="avviso-backup azione" onClick={onMisure}>
          <Icona nome="piu" dim={20} />
          <span><strong>Prendi le misure</strong> Collo, spalle e vita servono per grasso corporeo e proporzioni. Ci vogliono 2 minuti con un metro da sarta.</span>
        </button>
      )}

      <div className="griglia-analisi">
        <div className="tessera-analisi">
          <small>Grasso corporeo</small>
          <strong>{a.bf != null ? <><Numero valore={a.bf} formato={uno} />%</> : '—'}</strong>
          <Livello g={a.bfGiudizio} />
          <span className="fonte">
            {a.bfFonte === 'navy' ? 'Formula US Navy dalle tue misure' : a.bfFonte === 'misura' ? 'Tua stima nel diario' : a.bfFonte === 'profilo' ? 'Stima del profilo' : 'Servono collo e vita'}
            {a.bfNavy != null && a.bfFonte !== 'navy' && ` · Navy: ${uno(a.bfNavy)}%`}
            {a.bfFonte === 'navy' && profilo.bf != null && ` · tua stima: ${uno(profilo.bf)}%`}
          </span>
        </div>
        <div className="tessera-analisi">
          <small>BMI</small>
          <strong>{a.bmi != null ? <Numero valore={a.bmi} formato={uno} /> : '—'}</strong>
          <Livello g={a.bmiGiudizio} />
          <span className="fonte">Non distingue muscolo e grasso</span>
        </div>
        <div className="tessera-analisi larga">
          <small>FFMI · muscolo rispetto all'altezza</small>
          <strong>{a.ffmiNorm != null ? <Numero valore={a.ffmiNorm} formato={uno} /> : '—'}</strong>
          <Livello g={a.ffmiGiudizio} />
          {a.ffmiNorm != null && <Scala valore={a.ffmiNorm} min={15} max={26} ideale={25} etichette={['15', '25 = limite naturale tipico']} />}
        </div>
        <div className="tessera-analisi larga">
          <small>Spalle / vita · forma a V</small>
          <strong>{a.adone != null ? <Numero valore={a.adone} formato={due} /> : '—'}</strong>
          <Livello g={a.adoneGiudizio} />
          {a.adone != null ? <Scala valore={a.adone} min={1.2} max={1.8} ideale={1.618} etichette={['1,20', 'ideale 1,618']} /> : <span className="fonte">Servono spalle e vita</span>}
        </div>
      </div>

      {a.kcal != null && (
        <section className="carta nutrizione">
          <h2 className="titolo-sezione"><Icona nome="fiamma" dim={20} /> Per {OBIETTIVI.find((o) => o.id === profilo.obiettivo)?.nome.toLowerCase()}</h2>
          <div className="kcal-grande"><Numero valore={a.kcal} formato={(n) => Math.round(n).toLocaleString('it-IT')} /> <em>kcal al giorno</em></div>
          <p className="nota-tenue">Mantenimento stimato {Math.round(a.mantenimento!).toLocaleString('it-IT')} kcal · metabolismo a riposo {Math.round(a.bmr!).toLocaleString('it-IT')} kcal</p>
          <div className="macro">
            {[
              { n: 'Proteine', g: a.proteine!, k: 4, c: 'p' },
              { n: 'Carboidrati', g: a.carboidrati!, k: 4, c: 'c' },
              { n: 'Grassi', g: a.grassi!, k: 9, c: 'g' },
            ].map((m) => (
              <div key={m.n} className={`macro-${m.c}`}>
                <div className="macro-barra"><span style={{ width: `${((m.g * m.k) / a.kcal!) * 100}%` }} /></div>
                <strong>{m.g} g</strong><small>{m.n}</small>
              </div>
            ))}
          </div>
          {a.ritmo && (
            <p className="ritmo">Ritmo giusto: <b>+{kg(Math.round(a.ritmo.min * 100) / 100)}–{kg(Math.round(a.ritmo.max * 100) / 100)} kg a settimana</b> (circa +{uno(a.ritmo.min * 4.3)}–{uno(a.ritmo.max * 4.3)} kg al mese).</p>
          )}
          {a.correzione && <p className={`correzione ${a.correzione.delta > 0 ? 'su' : a.correzione.delta < 0 ? 'giu' : 'ok'}`}>{a.correzione.testo}</p>}
          {!a.andamento && <p className="nota-tenue">Pesati 3–4 volte a settimana al mattino: dopo 2 settimane ti dico se stai crescendo al ritmo giusto e se correggere le calorie.</p>}
        </section>
      )}

      {pesi.length > 0 && fascia && (
        <section className="carta">
          <h2 className="titolo-sezione">Peso e proiezione</h2>
          <p className="nota-tenue">In verde la fascia in cui dovresti stare nelle prossime 12 settimane.</p>
          <GraficoLinea punti={pesi} formato={uno} fascia={fascia} />
        </section>
      )}

      {a.potenziale && (
        <section className="carta potenziale">
          <h2 className="titolo-sezione">Potenziale naturale</h2>
          <div className="potenziale-alto">
            <div className="anello-potenziale">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" className="anello-fondo" />
                <circle cx="50" cy="50" r="42" className="anello-pieno animato" pathLength={100}
                  strokeDasharray={`${Math.min(100, a.potenziale.raggiunto * 100)} 100`} transform="rotate(-90 50 50)" />
              </svg>
              <div><strong><Numero valore={a.potenziale.raggiunto * 100} formato={(n) => `${Math.round(n)}%`} /></strong><small>raggiunto</small></div>
            </div>
            <p>Massa magra massima stimata <b>{uno(a.potenziale.magraMax)} kg</b>: circa <b>{Math.round(a.potenziale.pesoMax)} kg</b> di peso al 10% di grasso.</p>
          </div>
          <div className="misure-potenziale">
            {a.potenziale.misure.map((m) => (
              <div key={m.chiave} className="riga-potenziale">
                <span>{m.nome}</span>
                <div className="barra-potenziale"><i style={{ width: `${m.attuale ? Math.min(100, (m.attuale / m.massimo) * 100) : 0}%` }} /></div>
                <b>{m.attuale ? uno(m.attuale) : '—'}</b><small>/ {uno(m.massimo)} cm</small>
              </div>
            ))}
          </div>
          <p className="nota-tenue piccolo">Formula di Casey Butt (polso, caviglia, altezza), tarata su atleti naturali al ~10% di grasso. È un'indicazione, non un limite certo.</p>
        </section>
      )}
      {!a.potenziale && (
        <button className="avviso-backup azione" onClick={() => setModifica(true)}>
          <Icona nome="trofeo" dim={20} />
          <span><strong>Scopri il tuo potenziale</strong> Aggiungi al profilo la circonferenza del polso e della caviglia.</span>
        </button>
      )}

      <section className="blocco">
        <h2 className="titolo-sezione">Cosa ti dico io</h2>
        <ul className="consigli-fisico">
          {consigli(a, profilo).map((c, i) => <li key={i} style={{ animationDelay: `${i * 60}ms` }}>{c}</li>)}
        </ul>
      </section>

      {modifica && <EditorProfilo onChiudi={() => setModifica(false)} />}
    </>
  );
}

export function EditorProfilo({ onChiudi }: { onChiudi: () => void }) {
  const { impostazioni } = useStato();
  const [p, setP] = useState<Profilo>(impostazioni.profilo ?? { sesso: 'M', obiettivo: 'pulito', giorni: 4 });
  const [auto, setAuto] = useState(impostazioni.nutrizioneAuto ?? true);
  const salva = () => { salvaImpostazioni({ profilo: p, nutrizioneAuto: auto }); onChiudi(); };
  const imposta = <K extends keyof Profilo>(k: K, v: Profilo[K]) => setP({ ...p, [k]: v });

  return (
    <Foglio titolo="Il tuo profilo" onChiudi={onChiudi} alto piede={<button className="tasto primario largo" onClick={salva}>Salva</button>}>
      <div className="chips a-capo">
        <button className={`chip${p.sesso === 'M' ? ' attivo' : ''}`} onClick={() => imposta('sesso', 'M')}>Uomo</button>
        <button className={`chip${p.sesso === 'F' ? ' attivo' : ''}`} onClick={() => imposta('sesso', 'F')}>Donna</button>
      </div>
      <div className="griglia-campi spazio">
        <label className="campo-etichettato"><span>Età</span><CampoNumero intero valore={p.eta} onCambia={(n) => imposta('eta', n ?? undefined)} segnaposto="anni" /></label>
        <label className="campo-etichettato"><span>Altezza (cm)</span><CampoNumero intero valore={p.altezza} onCambia={(n) => imposta('altezza', n ?? undefined)} segnaposto="es. 179" /></label>
        <label className="campo-etichettato"><span>Polso (cm)</span><CampoNumero valore={p.polso} onCambia={(n) => imposta('polso', n ?? undefined)} segnaposto="es. 16" /></label>
        <label className="campo-etichettato"><span>Caviglia (cm)</span><CampoNumero valore={p.caviglia} onCambia={(n) => imposta('caviglia', n ?? undefined)} segnaposto="es. 21" /></label>
      </div>
      <p className="nota-tenue">Polso: subito sopra l'osso sporgente, verso la mano. Caviglia: nel punto più stretto, sopra l'osso.</p>
      <label className="campo-etichettato"><span>Grasso corporeo stimato a occhio (%)</span><CampoNumero valore={p.bf} onCambia={(n) => imposta('bf', n ?? undefined)} segnaposto="es. 11" /></label>
      <p className="nota-tenue">Usato solo finché non inserisci collo e vita: poi lo calcolo io con la formula US Navy.</p>

      <p className="etichetta-sezione">Obiettivo</p>
      <div className="scelte">
        {OBIETTIVI.map((o) => (
          <button key={o.id} className={`scelta${p.obiettivo === o.id ? ' attiva' : ''}`} onClick={() => imposta('obiettivo', o.id)}>
            <strong>{o.nome}</strong><small>{o.desc}</small>
          </button>
        ))}
      </div>
      <p className="etichetta-sezione">Allenamenti a settimana</p>
      <div className="chips a-capo">
        {[3, 4, 5, 6].map((g) => <button key={g} className={`chip${p.giorni === g ? ' attivo' : ''}`} onClick={() => imposta('giorni', g)}>{g}</button>)}
      </div>
      <label className="interruttore">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
        <span>Obiettivi di calorie e proteine calcolati da me <small>Si aggiornano da soli quando cambia il tuo peso.</small></span>
      </label>
      <p className="nota-tenue piccolo">Ritmo consigliato per «{OBIETTIVI.find((o) => o.id === p.obiettivo)?.nome}»: {RITMO[p.obiettivo][0]}–{RITMO[p.obiettivo][1]}% del peso a settimana. {plurale(p.giorni, 'allenamento', 'allenamenti')} a settimana.</p>
    </Foglio>
  );
}
