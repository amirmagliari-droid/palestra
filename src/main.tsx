import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Galleria } from './esecuzione/Galleria';
import { Galleria3D } from './tre/Galleria3D';
import './stile.css';

Object.assign(window, { __palestraVersione: __VERSIONE__ });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.hash.startsWith('#galleria') ? <Galleria /> : location.hash.startsWith('#tre') ? <Galleria3D /> : <App />}
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // Avvisa dopo l'aggiornamento automatico.
  try {
    if (sessionStorage.getItem('palestra-aggiornata')) {
      sessionStorage.removeItem('palestra-aggiornata');
      setTimeout(() => import('./store').then((m) => m.avvisa('App aggiornata all\'ultima versione')), 900);
    }
  } catch { /* niente */ }

  window.addEventListener('load', () => {
    const avevaVersione = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      // Su iPhone l'app torna dallo sfondo senza ricaricarsi: controlla gli aggiornamenti ogni volta che riappare.
      const controlla = () => { reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') controlla(); });
      window.setInterval(controlla, 30 * 60 * 1000);
    }).catch(() => { /* senza offline, ma l'app funziona */ });

    // Appena la versione nuova è pronta, ricarica (i dati e l'allenamento in corso sono salvati sul telefono).
    let fatto = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!avevaVersione || fatto) return;
      fatto = true;
      const ricarica = () => {
        try { sessionStorage.setItem('palestra-aggiornata', '1'); } catch { /* niente */ }
        location.reload();
      };
      const attivo = document.activeElement as HTMLElement | null;
      if (attivo && (attivo.tagName === 'INPUT' || attivo.tagName === 'TEXTAREA')) attivo.addEventListener('blur', ricarica, { once: true });
      else ricarica();
    });
  });
}
