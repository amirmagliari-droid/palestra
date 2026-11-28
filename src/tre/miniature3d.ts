// Miniature 3D degli esercizi: un solo motore fuori schermo le fotografa una alla volta e le tiene in memoria.
import type { Gruppo } from '../tipi';
import { Motore3D, supportaWebGL } from './motore3d';

const cache = new Map<string, string>();
const attese = new Map<string, ((u: string | null) => void)[]>();
const coda: { id: string; gruppo?: Gruppo }[] = [];
let motore: Motore3D | null = null;
let lavora = false;
let disponibile = typeof document !== 'undefined' && supportaWebGL();

function prossima() {
  if (lavora) return;
  const voce = coda.shift();
  if (!voce) return;
  lavora = true;
  // una per volta, lasciando respirare l'interfaccia tra una foto e l'altra
  setTimeout(() => {
    let url: string | null = null;
    try {
      if (!motore) {
        const c = document.createElement('canvas');
        c.width = 300; c.height = 300;
        c.style.width = '300px'; c.style.height = '300px';
        motore = new Motore3D(c, { fermo: true, ombre: true });
        motore.renderer.setSize(300, 300, false);
      }
      url = motore.foto(voce.id, voce.gruppo);
      cache.set(voce.id, url);
    } catch {
      // niente 3D su questo dispositivo: restano i disegni
      url = null;
      disponibile = false;
      coda.length = 0;
    }
    (attese.get(voce.id) ?? []).forEach((f) => f(url));
    attese.delete(voce.id);
    lavora = false;
    prossima();
  }, 30);
}

/** Restituisce subito la miniatura se pronta, altrimenti la prepara e chiama `pronta` quando c'è. */
export function miniatura(id: string, gruppo: Gruppo | undefined, pronta: (u: string | null) => void): string | null {
  if (!disponibile) return null;
  const c = cache.get(id);
  if (c) return c;
  const l = attese.get(id);
  if (l) l.push(pronta);
  else { attese.set(id, [pronta]); coda.push({ id, gruppo }); prossima(); }
  return null;
}
export const giaPronta = (id: string) => cache.get(id) ?? null;
