import { useCallback, useEffect, useState } from 'react';
import type { Allenamento, Scheda } from './tipi';
import { allenamentoAttivo, avvisa, carica, iniziaAllenamento, useStato } from './store';
import { durata } from './util';
import { BarraTimer } from './componenti/BarraTimer';
import { Icona } from './componenti/Icona';
import { Oggi } from './schermate/Oggi';
import { Schede } from './schermate/Schede';
import { Progressi } from './schermate/Progressi';
import { Corpo } from './schermate/Corpo';
import { Impostazioni } from './schermate/Impostazioni';
import { SchermataAllenamento } from './schermate/Allenamento';
import { Riepilogo } from './schermate/Riepilogo';

type Scheda_ = 'oggi' | 'schede' | 'progressi' | 'corpo';
const SCHEDE: { id: Scheda_; nome: string }[] = [
  { id: 'oggi', nome: 'Oggi' },
  { id: 'schede', nome: 'Schede' },
  { id: 'progressi', nome: 'Progressi' },
  { id: 'corpo', nome: 'Corpo' },
];

export default function App() {
  const stato = useStato();
  const [scheda, setScheda] = useState<Scheda_>('oggi');
  const [inAllenamento, setInAllenamento] = useState(false);
  const [riepilogo, setRiepilogo] = useState<string | null>(null);
  const [impostazioni, setImpostazioni] = useState(false);

  useEffect(() => {
    // All'avvio, se c'era un allenamento a metà, riaprilo.
    void carica().then(() => { if (allenamentoAttivo()) setInAllenamento(true); });
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [scheda, inAllenamento, riepilogo]);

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
  const fineRiepilogo = useCallback(() => { setRiepilogo(null); setScheda('oggi'); }, []);

  if (!stato.pronto) return <div className="avvio"><Icona nome="orologio" dim={28} /></div>;

  const attivo = stato.allenamenti.find((a) => !a.fine);
  let pagina;
  if (riepilogo) {
    pagina = <Riepilogo id={riepilogo} onFatto={fineRiepilogo} />;
  } else if (inAllenamento && attivo) {
    pagina = <SchermataAllenamento id={attivo.id} onChiudi={chiudiAllenamento}
      onFinito={(id) => { setInAllenamento(false); setRiepilogo(id); }} />;
  } else {
    pagina = (
      <>
        {scheda === 'oggi' && <Oggi onInizia={inizia} onRiprendi={() => setInAllenamento(true)}
          onVaiSchede={() => setScheda('schede')} onImpostazioni={() => setImpostazioni(true)} />}
        {scheda === 'schede' && <Schede onInizia={inizia} />}
        {scheda === 'progressi' && <Progressi />}
        {scheda === 'corpo' && <Corpo />}
      </>
    );
  }
  const conBarre = !riepilogo && !(inAllenamento && attivo);

  return (
    <div className={`app${conBarre ? ' con-barre' : ''}`}>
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
          <nav className="barra-schede" aria-label="Sezioni">
            {SCHEDE.map((s) => (
              <button key={s.id} className={scheda === s.id ? 'attiva' : ''} aria-current={scheda === s.id ? 'page' : undefined}
                onClick={() => setScheda(s.id)}>
                <Icona nome={s.id} dim={24} spessore={scheda === s.id ? 2.3 : 1.8} />
                <span>{s.nome}</span>
              </button>
            ))}
          </nav>
        )}
      </div>

      {impostazioni && <Impostazioni onChiudi={() => setImpostazioni(false)} />}
      {stato.avviso && (
        <div key={stato.avviso.n} className={`avviso${stato.avviso.errore ? ' errore' : ''}`} role="status">{stato.avviso.testo}</div>
      )}
    </div>
  );
}
