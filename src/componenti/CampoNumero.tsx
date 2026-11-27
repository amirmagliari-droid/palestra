import { useEffect, useState } from 'react';
import { leggiNumero } from '../util';

const comeTesto = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

/** Campo numerico che accetta la virgola e apre il tastierino giusto su iPhone. */
export function CampoNumero({ valore, onCambia, segnaposto, intero, etichetta, className }: {
  valore: number | null | undefined;
  onCambia: (n: number | null) => void;
  segnaposto?: string;
  intero?: boolean;
  etichetta?: string;
  className?: string;
}) {
  const [testo, setTesto] = useState(comeTesto(valore));
  useEffect(() => {
    if (leggiNumero(testo) !== (valore ?? null)) setTesto(comeTesto(valore));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valore]);

  return (
    <input
      className={className ?? 'campo'}
      type="text"
      inputMode={intero ? 'numeric' : 'decimal'}
      enterKeyHint="done"
      aria-label={etichetta}
      value={testo}
      placeholder={segnaposto}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.,]/g, '');
        setTesto(t);
        onCambia(leggiNumero(t));
      }}
    />
  );
}
