// Componente React della scena 3D (caricato a parte: three.js pesa, così l'app si apre subito).
import { useEffect, useRef, useState } from 'react';
import type { Gruppo } from '../tipi';
import { esecuzioneDi } from '../esecuzione/esercizi';
import { Motore3D } from './motore3d';

export default function Scena3D({ esercizioId, gruppo, didascalia = true, suggerimento = true }: {
  esercizioId: string;
  gruppo?: Gruppo;
  didascalia?: boolean;
  suggerimento?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const motore = useRef<Motore3D | null>(null);
  const barra = useRef<HTMLElement>(null);
  const [fase, setFase] = useState<0 | 1>(0);
  const { def } = esecuzioneDi(esercizioId, gruppo);

  useEffect(() => {
    // tela nuova a ogni montaggio: un contesto grafico chiuso non si può riusare
    const tela = document.createElement('canvas');
    box.current!.prepend(tela);
    const m = new Motore3D(tela);
    motore.current = m;
    let ultima: 0 | 1 = 0;
    m.onFase = (f, ciclo) => {
      if (f !== ultima) { ultima = f; setFase(f); }
      if (barra.current) barra.current.style.width = `${ciclo * 100}%`;
    };
    m.ridimensiona();
    m.carica(esercizioId, gruppo);
    m.avvia();
    const ro = new ResizeObserver(() => m.ridimensiona());
    ro.observe(box.current!);
    const io = new IntersectionObserver(([e]) => m.pausa(!e.isIntersecting));
    io.observe(box.current!);
    return () => { ro.disconnect(); io.disconnect(); m.distruggi(); tela.remove(); motore.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { motore.current?.carica(esercizioId, gruppo); }, [esercizioId, gruppo]);

  return (
    <div ref={box} className="scena3d">
      {suggerimento && <span className="gira">↻ trascina per ruotare</span>}
      {didascalia && !def.statico && def.fasi && (
        <div className="fase-barra">
          <span className={`fase fase-${fase}`}>{def.fasi[fase]}</span>
          <span className="tempo"><i ref={barra} /></span>
          <span className="tempo-etichetta">1 s su · 2 s giù</span>
        </div>
      )}
    </div>
  );
}
