import { useEffect, useRef, useState } from 'react';
import { leggiStato } from '../store';
import { cambiaTimer, fermaTimer, suona, useTimer } from '../timer';
import { orologio, vibra } from '../util';
import { Icona } from './Icona';

/** Barra in basso con il conto alla rovescia del recupero. */
export function BarraTimer() {
  const t = useTimer();
  const [ora, setOra] = useState(Date.now());
  const avvisato = useRef<number | null>(null);

  useEffect(() => {
    if (!t.fine) return;
    const id = window.setInterval(() => setOra(Date.now()), 250);
    return () => clearInterval(id);
  }, [t.fine]);

  const resto = t.fine ? (t.fine - ora) / 1000 : 0;
  const finito = !!t.fine && resto <= 0;

  useEffect(() => {
    if (!finito || !t.fine || avvisato.current === t.fine) return;
    avvisato.current = t.fine;
    // Se l'app era in background da tanto non suona: il recupero è finito da un pezzo.
    if (Date.now() - t.fine < 10000) {
      if (leggiStato().impostazioni.suono) suona();
      vibra([200, 100, 200]);
    }
    const id = window.setTimeout(fermaTimer, 4000);
    return () => clearTimeout(id);
  }, [finito, t.fine]);

  if (!t.fine) return null;
  const quota = Math.min(1, Math.max(0, resto / t.totale));

  return (
    <div className={`barra-timer${finito ? ' finito' : ''}`} role="timer" aria-live="polite">
      <div className="anello-timer" aria-hidden="true">
        <svg viewBox="0 0 48 48">
          <circle cx="24" cy="24" r="20" className="anello-timer-fondo" />
          <circle cx="24" cy="24" r="20" className="anello-timer-pieno" pathLength={100}
            strokeDasharray={`${quota * 100} 100`} transform="rotate(-90 24 24)" />
        </svg>
        <Icona nome={finito ? 'spunta' : 'orologio'} dim={16} spessore={2.4} />
      </div>
      <div className="tempo-timer">
        <strong>{finito ? 'Via!' : orologio(resto)}</strong>
        <small>{finito ? 'Recupero finito: prossima serie' : t.etichetta ? `Recupero · ${t.etichetta}` : 'Recupero'}</small>
      </div>
      <button className="tasto-timer" onClick={() => cambiaTimer(-15)} disabled={finito} aria-label="Togli 15 secondi">−15</button>
      <button className="tasto-timer" onClick={() => cambiaTimer(15)} disabled={finito} aria-label="Aggiungi 15 secondi">+15</button>
      <button className="tasto-timer salta" onClick={fermaTimer}>{finito ? 'OK' : 'Salta'}</button>
    </div>
  );
}
