import { useEffect, useRef, useState } from 'react';

const riduciMovimento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Numero che sale fino al valore con un'animazione morbida. */
export function Numero({ valore, formato, durata = 900 }: { valore: number; formato: (n: number) => string; durata?: number }) {
  const [mostrato, setMostrato] = useState(riduciMovimento() ? valore : 0);
  const da = useRef(mostrato);
  useEffect(() => {
    if (riduciMovimento()) { setMostrato(valore); return; }
    const inizio = performance.now();
    const partenza = da.current;
    let raf = 0;
    const passo = (ora: number) => {
      const t = Math.min(1, (ora - inizio) / durata);
      const e = 1 - Math.pow(1 - t, 3);
      const v = partenza + (valore - partenza) * e;
      da.current = v;
      setMostrato(v);
      if (t < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [valore, durata]);
  return <>{formato(mostrato)}</>;
}
