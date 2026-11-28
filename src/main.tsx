import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Galleria } from './esecuzione/Galleria';
import './stile.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.hash.startsWith('#galleria') ? <Galleria /> : <App />}
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* senza offline, ma l'app funziona */ });
  });
}
