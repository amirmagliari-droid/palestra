import { useEffect, type ReactNode } from 'react';
import { Icona } from './Icona';

/** Pannello che sale dal basso, come quelli di iOS. */
export function Foglio({ titolo, onChiudi, children, piede, alto }: {
  titolo: string;
  onChiudi: () => void;
  children: ReactNode;
  piede?: ReactNode;
  alto?: boolean;
}) {
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => { if (e.key === 'Escape') onChiudi(); };
    window.addEventListener('keydown', tasto);
    document.body.classList.add('bloccato');
    return () => {
      window.removeEventListener('keydown', tasto);
      if (document.querySelectorAll('.foglio').length <= 1) document.body.classList.remove('bloccato');
    };
  }, [onChiudi]);

  return (
    <div className="velo" onClick={onChiudi}>
      <div className={`foglio${alto ? ' alto' : ''}`} role="dialog" aria-modal="true" aria-label={titolo} onClick={(e) => e.stopPropagation()}>
        <div className="foglio-testa">
          <h2>{titolo}</h2>
          <button className="tasto-icona" onClick={onChiudi} aria-label="Chiudi"><Icona nome="chiudi" /></button>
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
