// Archivio sul telefono (IndexedDB). Ogni tipo di dato ha il suo contenitore.
export const CONTENITORI = ['esercizi', 'schede', 'allenamenti', 'corpo', 'foto', 'impostazioni', 'traguardi'] as const;
export type Contenitore = (typeof CONTENITORI)[number];

let aperto: Promise<IDBDatabase> | null = null;

function apri(): Promise<IDBDatabase> {
  if (!aperto) {
    aperto = new Promise((ok, ko) => {
      const r = indexedDB.open('palestra', 2);
      r.onupgradeneeded = () => {
        for (const c of CONTENITORI) {
          if (!r.result.objectStoreNames.contains(c)) r.result.createObjectStore(c, { keyPath: 'id' });
        }
      };
      r.onsuccess = () => {
        // Se un'altra copia dell'app aggiorna il database, questa si fa da parte invece di bloccarla.
        r.result.onversionchange = () => r.result.close();
        ok(r.result);
      };
      r.onerror = () => ko(r.error);
    });
  }
  return aperto;
}

function finita(tx: IDBTransaction): Promise<void> {
  return new Promise((ok, ko) => {
    tx.oncomplete = () => ok();
    tx.onerror = () => ko(tx.error);
    tx.onabort = () => ko(tx.error);
  });
}

export async function tutti<T>(c: Contenitore): Promise<T[]> {
  const db = await apri();
  const r = db.transaction(c).objectStore(c).getAll();
  return new Promise((ok, ko) => {
    r.onsuccess = () => ok(r.result as T[]);
    r.onerror = () => ko(r.error);
  });
}

export async function salva(c: Contenitore, valore: { id: string }): Promise<void> {
  const db = await apri();
  const tx = db.transaction(c, 'readwrite');
  tx.objectStore(c).put(valore);
  await finita(tx);
}

export async function elimina(c: Contenitore, id: string): Promise<void> {
  const db = await apri();
  const tx = db.transaction(c, 'readwrite');
  tx.objectStore(c).delete(id);
  await finita(tx);
}

/** Svuota tutto e scrive i dati passati, in un'unica operazione (o tutto o niente). */
export async function sostituisci(dati: Record<Contenitore, { id: string }[]>): Promise<void> {
  const db = await apri();
  const tx = db.transaction([...CONTENITORI], 'readwrite');
  for (const c of CONTENITORI) {
    const s = tx.objectStore(c);
    s.clear();
    for (const v of dati[c]) s.put(v);
  }
  await finita(tx);
}
