import { useCallback, useEffect, useState } from 'react';
import type { Allenamento, Scheda, Traguardo } from './tipi';
import { allenamentoAttivo, avvisa, carica, iniziaAllenamento, salvaTraguardo, useStato } from './store';
import { controlla } from './traguardi';
import { durata, vibra } from './util';
import { BarraTimer } from './componenti/BarraTimer';
import { Coriandoli, lanciaCoriandoli } from './componenti/Coriandoli';
import { Icona } from './componenti/Icona';
import { Oggi } from './schermate/Oggi';
import { Schede } from './schermate/Schede';
import { Progressi } from './schermate/Progressi';
import { Corpo } from './schermate/Corpo';
import { Traguardi, formatoValore } from './schermate/Traguardi';
import { Impostazioni } from './schermate/Impostazioni';
import { SchermataAllenamento } from './schermate/Allenamento';
import { Riepilogo } from './schermate/Riepilogo';

type Sezione = 'oggi' | 'schede' | 'progressi' | 'corpo' | 'obiettivi';
const SEZIONI: { id: Sezione; nome: string; icona: string }[] = [
  { id: 'oggi', nome: 'Oggi', icona: 'oggi' },
  { id: 'schede', nome: 'Schede', icona: 'schede' },
  { id: 'progressi', nome: 'Progressi', icona: 'progressi' },
  { id: 'corpo', nome: 'Corpo', icona: 'corpo' },
  { id: 'obiettivi', nome: 'Obiettivi', icona: 'trofeo' },
];

export default function App() {
  const stato = useStato();
  const [sezione, setSezione] = useState<Sezione>('oggi');
  const [inAllenamento, setInAllenamento] = useState(false);
  const [riepilogo, setRiepilogo] = useState<string | null>(null);
  const [impostazioni, setImpostazioni] = useState(false);
  const [festa, setFesta] = useState<Traguardo[] | null>(null);

  useEffect(() => {
    // All'avvio, se c'era un allenamento a metà, riaprilo.
    void carica().then(() => { if (allenamentoAttivo()) setInAllenamento(true); });
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [sezione, inAllenamento, riepilogo]);

  // Traguardi: appena ne superi uno, festa e passo successivo.
  useEffect(() => {
    if (!stato.pronto || !stato.traguardi.length) return;
    const { raggiunti, nuovi } = controlla(stato);
    if (!raggiunti.length) return;
    raggiunti.forEach(salvaTraguardo);
    nuovi.forEach(salvaTraguardo);
    setFesta(raggiunti);
    lanciaCoriandoli(1.3);
    vibra([30, 50, 30, 50, 60]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stato.pronto, stato.allenamenti, stato.corpo, stato.traguardi, stato.impostazioni]);

  const inizia = (da?: Scheda | Allenamento) => {
    if (allenamentoAttivo()) {
      avvisa('Hai già un allenamento in corso');
      setInAllenamento(true);
      return;
    }
    iniziaAllenamento(da);
    setInAllenamento(true);
  };
  const chiudiAllenamento = useCallback(() => setInAllenamento(false), []);
  const fineRiepilogo = useCallback(() => { setRiepilogo(null); setSezione('oggi'); }, []);

  if (!stato.pronto) return <div className="avvio"><div className="avvio-logo"><Icona nome="trofeo" dim={30} /></div></div>;

  const attivo = stato.allenamenti.find((a) => !a.fine);
  const indice = SEZIONI.findIndex((s) => s.id === sezione);
  let pagina;
  if (riepilogo) {
    pagina = <Riepilogo id={riepilogo} onFatto={fineRiepilogo} />;
  } else if (inAllenamento && attivo) {
    pagina = <SchermataAllenamento id={attivo.id} onChiudi={chiudiAllenamento}
      onFinito={(id) => { setInAllenamento(false); setRiepilogo(id); }} />;
  } else {
    pagina = (
      <div key={sezione} className="pagina-entra">
        {sezione === 'oggi' && <Oggi onInizia={inizia} onRiprendi={() => setInAllenamento(true)}
          onVaiSchede={() => setSezione('schede')} onImpostazioni={() => setImpostazioni(true)} />}
        {sezione === 'schede' && <Schede onInizia={inizia} />}
        {sezione === 'progressi' && <Progressi />}
        {sezione === 'corpo' && <Corpo />}
        {sezione === 'obiettivi' && <Traguardi />}
      </div>
    );
  }
  const conBarre = !riepilogo && !(inAllenamento && attivo);

  return (
    <div className={`app${conBarre ? ' con-barre' : ''}${conBarre && attivo ? ' con-corso' : ''}`}>
      <div className="aurora" aria-hidden="true" />
      {pagina}

      <div className="fondo">
        <BarraTimer />
        {conBarre && attivo && (
          <button className="barra-in-corso" onClick={() => setInAllenamento(true)}>
            <span className="pallino" />
            <span><strong>{attivo.nome}</strong> · in corso da {durata(Date.now() - attivo.inizio)}</span>
            <span className="cta">Riprendi</span>
          </button>
        )}
        {conBarre && (
          <nav className="barra-schede" aria-label="Sezioni" style={{ ['--i' as string]: indice }}>
            <span className="indicatore" aria-hidden="true" />
            {SEZIONI.map((s) => (
              <button key={s.id} className={sezione === s.id ? 'attiva' : ''} aria-current={sezione === s.id ? 'page' : undefined}
                onClick={() => { setSezione(s.id); vibra(8); }}>
                <Icona nome={s.icona} dim={23} spessore={sezione === s.id ? 2.3 : 1.8} />
                <span>{s.nome}</span>
              </button>
            ))}
          </nav>
        )}
      </div>

      {impostazioni && <Impostazioni onChiudi={() => setImpostazioni(false)} />}
      {festa && (
        <div className="festa" onClick={() => setFesta(null)}>
          <div className="festa-carta" onClick={(e) => e.stopPropagation()}>
            <div className="festa-coppa"><Icona nome="trofeo" dim={46} spessore={2.2} /></div>
            <h2>{festa.length > 1 ? 'Obiettivi raggiunti!' : 'Obiettivo raggiunto!'}</h2>
            {festa.map((t) => (
              <p key={t.id}><strong>{t.titolo}: {formatoValore(t, t.meta)}</strong><small>partito da {formatoValore(t, t.partenza)}</small></p>
            ))}
            <p className="nota-tenue">Ti ho già preparato il prossimo passo in «Obiettivi».</p>
            <button className="tasto primario largo grande" onClick={() => setFesta(null)}>Grande!</button>
          </div>
        </div>
      )}
      <Coriandoli />
      {stato.avviso && (
        <div key={stato.avviso.n} className={`avviso${stato.avviso.errore ? ' errore' : ''}`} role="status">{stato.avviso.testo}</div>
      )}
    </div>
  );
}
