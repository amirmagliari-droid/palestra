import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';

// Versione mostrata nell'app (commit + data della build): serve a capire quale versione si sta guardando.
const commit = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'locale'; } })();
const VERSIONE = `${commit} · ${new Date().toISOString().slice(0, 19).replace('T', ' ')}`;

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
  define: { __VERSIONE__: JSON.stringify(VERSIONE) },
  plugins: [react(), serviceWorker()],
});
