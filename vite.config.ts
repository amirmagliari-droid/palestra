import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Scrive sw.js con l'elenco dei file della build, così l'app funziona offline dal primo avvio.
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const generati = Object.keys(bundle).filter((f) => f !== 'index.html' && !f.endsWith('.map'));
      const statici = ['manifest.webmanifest', 'icona.svg', 'icona-180.png', 'icona-192.png', 'icona-512.png'];
      const file = ['./', ...statici, ...generati];
      const versione = createHash('sha1').update(file.join('|')).digest('hex').slice(0, 10);
      const sorgente = readFileSync('src/sw.js', 'utf8')
        .replace('__VERSIONE__', versione)
        .replace('__FILE__', JSON.stringify(file));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sorgente });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
});
