import { useEffect, useState } from 'react';
import { GRUPPI, type Esercizio, type Gruppo } from '../tipi';
import {
  avvisa, cancellaTutto, controllaBackup, creaBackup, eliminaEsercizio, esercizioUsato,
  ripristina, salvaEsercizio, salvaImpostazioni, useStato,
} from '../store';
import { giornoLungo, oggiISO, orologio, plurale, quantoFa } from '../util';
import { CampoNumero } from '../componenti/CampoNumero';
import { Conferma, Foglio } from '../componenti/Foglio';
import { Icona } from '../componenti/Icona';

const RECUPERI = [45, 60, 90, 120, 150, 180];

export function Impostazioni({ onChiudi }: { onChiudi: () => void }) {
  const { impostazioni: imp, allenamenti, esercizi } = useStato();
  const [esercizio, setEsercizio] = useState<Esercizio | null>(null);
  const [elenco, setElenco] = useState(false);
  const [daRipristinare, setDaRipristinare] = useState<ReturnType<typeof controllaBackup> | null>(null);
  const [cancella, setCancella] = useState(0);
  const [persistente, setPersistente] = useState<boolean | null>(null);

  useEffect(() => { navigator.storage?.persisted?.().then(setPersistente).catch(() => {}); }, []);

  const esporta = async () => {
    try {
      const b = await creaBackup();
      const nome = `palestra-backup-${oggiISO()}.json`;
      const file = new File([JSON.stringify(b)], nome, { type: 'application/json' });
      if (navigator.canShare?.({ files: [file] })) {
        // Su iPhone apre il menu Condividi: «Salva su File», AirDrop, Mail…
        await navigator.share({ files: [file], title: 'Backup Palestra' });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = nome;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
      salvaImpostazioni({ ultimoBackup: Date.now() });
      avvisa('Backup creato');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') avvisa(`Backup non riuscito: ${(e as Error).message}`, true);
    }
  };

  const importa = async (f: File | undefined) => {
    if (!f) return;
    try {
      setDaRipristinare(controllaBackup(JSON.parse(await f.text())));
    } catch (e) {
      avvisa(e instanceof SyntaxError ? 'Il file non è un JSON valido.' : (e as Error).message, true);
    }
  };

  const personali = [...esercizi].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));

  return (
    <Foglio titolo="Impostazioni" onChiudi={onChiudi} alto>
      <p className="etichetta-sezione">Recupero predefinito</p>
      <div className="chips a-capo">
        {RECUPERI.map((r) => (
          <button key={r} className={`chip${imp.recupero === r ? ' attivo' : ''}`} onClick={() => salvaImpostazioni({ recupero: r })}>{orologio(r)}</button>
        ))}
      </div>
      <label className="interruttore">
        <input type="checkbox" checked={imp.suono} onChange={(e) => salvaImpostazioni({ suono: e.target.checked })} />
        <span>Suono a fine recupero <small>Su iPhone non suona se è attivo il silenzioso.</small></span>
      </label>
      <label className="interruttore">
        <input type="checkbox" checked={imp.schermoAcceso} onChange={(e) => salvaImpostazioni({ schermoAcceso: e.target.checked })} />
        <span>Schermo sempre acceso durante l'allenamento</span>
      </label>

      <p className="etichetta-sezione">Obiettivi giornalieri</p>
      <div className="griglia-campi">
        <label className="campo-etichettato"><span>Calorie</span>
          <CampoNumero intero valore={imp.obiettivoKcal} segnaposto="es. 2500"
            onCambia={(n) => salvaImpostazioni({ obiettivoKcal: n ? Math.round(n) : undefined })} /></label>
        <label className="campo-etichettato"><span>Proteine (g)</span>
          <CampoNumero intero valore={imp.obiettivoProteine} segnaposto="es. 150"
            onCambia={(n) => salvaImpostazioni({ obiettivoProteine: n ? Math.round(n) : undefined })} /></label>
      </div>

      <p className="etichetta-sezione">Esercizi</p>
      <button className="riga-impostazione" onClick={() => setElenco(true)}>
        <span>Gestisci esercizi <small>{plurale(esercizi.length, 'esercizio', 'esercizi')}: rinomina, cambia gruppo, elimina</small></span>
        <Icona nome="destra" dim={18} />
      </button>

      <p className="etichetta-sezione">Backup</p>
      <div className="carta backup">
        <p>
          I dati sono <strong>solo su questo telefono</strong>. Se elimini l'app o iOS libera spazio, spariscono:
          salva un backup ogni tanto (per esempio su File → iCloud Drive).
        </p>
        <p className="nota-tenue">
          {imp.ultimoBackup ? `Ultimo backup: ${quantoFa(imp.ultimoBackup)} (${giornoLungo(imp.ultimoBackup)}).` : 'Non hai ancora fatto nessun backup.'}
          {persistente === true && ' Memoria protetta: Safari non la cancella da solo.'}
        </p>
        <div className="riga-tasti">
          <button className="tasto primario" onClick={esporta}><Icona nome="scarica" dim={18} /> Salva backup</button>
          <label className="tasto">
            <Icona nome="carica" dim={18} /> Ripristina
            <input type="file" accept="application/json,.json" hidden onChange={(e) => { void importa(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
      </div>

      <p className="etichetta-sezione">Zona pericolosa</p>
      <button className="tasto largo pericolo-contorno" onClick={() => setCancella(1)}>Cancella tutti i dati</button>
      <p className="nota-tenue centrato piccolo">Palestra · {plurale(allenamenti.filter((a) => a.fine).length, 'allenamento', 'allenamenti')} salvati<br />Versione {__VERSIONE__}</p>

      {elenco && (
        <Foglio titolo="Esercizi" onChiudi={() => setElenco(false)} alto>
          <ul className="elenco-esercizi">
            {personali.map((e) => (
              <li key={e.id}>
                <button className="riga-esercizio" onClick={() => setEsercizio(e)}>
                  <span><strong>{e.nome}</strong><small>{e.gruppo}{e.corpoLibero ? ' · corpo libero' : ''}</small></span>
                  <Icona nome="matita" dim={16} />
                </button>
              </li>
            ))}
          </ul>
        </Foglio>
      )}
      {esercizio && <EditorEsercizio iniziale={esercizio} onChiudi={() => setEsercizio(null)} />}

      {daRipristinare && (
        <Conferma titolo="Ripristinare il backup?" si="Sostituisci i dati" pericolo
          testo={<>Il backup del {giornoLungo(daRipristinare.creato)} contiene {plurale(daRipristinare.allenamenti.length, 'allenamento', 'allenamenti')}, {plurale(daRipristinare.schede.length, 'scheda', 'schede')} e {plurale(daRipristinare.foto.length, 'foto', 'foto')}. <strong>Sostituirà tutti i dati attuali.</strong></>}
          onNo={() => setDaRipristinare(null)}
          onSi={async () => {
            const b = daRipristinare;
            setDaRipristinare(null);
            try { await ripristina(b); avvisa('Backup ripristinato'); } catch (e) { avvisa(`Ripristino non riuscito: ${(e as Error).message}`, true); }
          }} />
      )}
      {cancella === 1 && (
        <Conferma titolo="Cancellare tutto?" si="Sì, continua" pericolo
          testo="Allenamenti, schede, misure e foto verranno cancellati da questo telefono."
          onNo={() => setCancella(0)} onSi={() => setCancella(2)} />
      )}
      {cancella === 2 && (
        <Conferma titolo="Sicuro sicuro?" si="Cancella per sempre" pericolo
          testo="Ultima conferma. Senza un backup non si torna indietro."
          onNo={() => setCancella(0)} onSi={async () => { setCancella(0); await cancellaTutto(); avvisa('Dati cancellati'); onChiudi(); }} />
      )}
    </Foglio>
  );
}

function EditorEsercizio({ iniziale, onChiudi }: { iniziale: Esercizio; onChiudi: () => void }) {
  const [e, setE] = useState(iniziale);
  const [elimina, setElimina] = useState(false);
  const usato = esercizioUsato(e.id);
  return (
    <Foglio titolo="Modifica esercizio" onChiudi={onChiudi} piede={
      <div className="riga-tasti">
        <button className="tasto" onClick={() => setElimina(true)} aria-label="Elimina esercizio"><Icona nome="cestino" /></button>
        <button className="tasto primario" onClick={() => { if (e.nome.trim()) { salvaEsercizio({ ...e, nome: e.nome.trim() }); onChiudi(); } }}>Salva</button>
      </div>
    }>
      <label className="campo-etichettato"><span>Nome</span>
        <input className="campo" value={e.nome} onChange={(x) => setE({ ...e, nome: x.target.value })} /></label>
      <p className="etichetta-sezione">Gruppo muscolare</p>
      <div className="chips a-capo">
        {GRUPPI.map((g: Gruppo) => (
          <button key={g} className={`chip${e.gruppo === g ? ' attivo' : ''}`} onClick={() => setE({ ...e, gruppo: g })}>{g}</button>
        ))}
      </div>
      <label className="interruttore">
        <input type="checkbox" checked={!!e.corpoLibero} onChange={(x) => setE({ ...e, corpoLibero: x.target.checked || undefined })} />
        <span>A corpo libero (i kg sono facoltativi)</span>
      </label>
      {elimina && (usato ? (
        <Conferma titolo="Non si può eliminare" si="OK" testo="Questo esercizio compare in una scheda o in un allenamento salvato. Puoi rinominarlo."
          onNo={() => setElimina(false)} onSi={() => setElimina(false)} />
      ) : (
        <Conferma titolo="Eliminare l'esercizio?" si="Elimina" pericolo testo={`«${e.nome}» sparirà dall'elenco.`}
          onNo={() => setElimina(false)} onSi={() => { eliminaEsercizio(e.id); onChiudi(); }} />
      ))}
    </Foglio>
  );
}
