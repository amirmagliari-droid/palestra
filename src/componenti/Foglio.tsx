import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icona } from './Icona';

/** Pannello che sale dal basso, come quelli di iOS: maniglia, trascina giù per chiudere, uscita animata. */
export function Foglio({ titolo, onChiudi, children, piede, alto }: {
  titolo: string;
  onChiudi: () => void;
  children: ReactNode;
  piede?: ReactNode;
  alto?: boolean;
}) {
  const [esce, setEsce] = useState(false);
  const foglio = useRef<HTMLDivElement>(null);
  const trascina = useRef<{ y: number; t: number; dy: number } | null>(null);

  const chiudi = useCallback(() => {
    if (esce) return;
    setEsce(true);
    window.setTimeout(onChiudi, 230);
  }, [esce, onChiudi]);

  useEffect(() => {
    const tasto = (e: KeyboardEvent) => { if (e.key === 'Escape') chiudi(); };
    window.addEventListener('keydown', tasto);
    document.body.classList.add('bloccato');
    return () => {
      window.removeEventListener('keydown', tasto);
      if (document.querySelectorAll('.foglio').length <= 1) document.body.classList.remove('bloccato');
    };
  }, [chiudi]);

  const giu = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    trascina.current = { y: e.clientY, t: performance.now(), dy: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (foglio.current) foglio.current.style.transition = 'none';
  };
  const muovi = (e: React.PointerEvent) => {
    const d = trascina.current;
    if (!d || !foglio.current) return;
    d.dy = Math.max(0, e.clientY - d.y);
    // Oltre i primi 60 px il foglio fa più resistenza, come su iOS.
    const resa = d.dy < 60 ? d.dy : 60 + (d.dy - 60) * 0.85;
    foglio.current.style.transform = `translateY(${resa}px)`;
  };
  const su = () => {
    const d = trascina.current;
    trascina.current = null;
    if (!d || !foglio.current) return;
    const velocita = d.dy / Math.max(1, performance.now() - d.t);
    foglio.current.style.transition = '';
    if (d.dy > 110 || velocita > 0.6) chiudi();
    else foglio.current.style.transform = '';
  };

  return (
    <div className={`velo${esce ? ' esce' : ''}`} onClick={chiudi}>
      <div ref={foglio} className={`foglio${alto ? ' alto' : ''}${esce ? ' esce' : ''}`} role="dialog" aria-modal="true" aria-label={titolo}
        onClick={(e) => e.stopPropagation()}>
        <div className="foglio-testa" onPointerDown={giu} onPointerMove={muovi} onPointerUp={su} onPointerCancel={su}>
          <span className="maniglia" aria-hidden="true" />
          <h2>{titolo}</h2>
          <button className="tasto-icona" onClick={chiudi} aria-label="Chiudi"><Icona nome="chiudi" /></button>
        </div>
        <div className="foglio-corpo">{children}</div>
        {piede && <div className="foglio-piede">{piede}</div>}
      </div>
    </div>
  );
}

/** Domanda di conferma (sì/no) in un pannello. */
export function Conferma({ titolo, testo, si, pericolo, onSi, onNo }: {
  titolo: string; testo: ReactNode; si: string; pericolo?: boolean; onSi: () => void; onNo: () => void;
}) {
  return (
    <Foglio titolo={titolo} onChiudi={onNo} piede={
      <div className="riga-tasti">
        <button className="tasto" onClick={onNo}>Annulla</button>
        <button className={`tasto ${pericolo ? 'pericolo' : 'primario'}`} onClick={onSi}>{si}</button>
      </div>
    }>
      <p className="testo-conferma">{testo}</p>
    </Foglio>
  );
}
