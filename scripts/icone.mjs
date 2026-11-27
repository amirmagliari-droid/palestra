// Disegna l'icona dell'app (manubrio) e la salva in PNG e SVG dentro public/.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const SFONDO = [11, 11, 12];
const ACCENTO = [212, 255, 58];
const ANGOLO = -Math.PI / 4;
// Rettangoli arrotondati nello spazio 512×512, prima della rotazione: [x, y, larghezza, altezza, raggio]
const FORME = [
  [150, 238, 212, 36, 8],
  [112, 168, 44, 176, 14], [356, 168, 44, 176, 14],
  [76, 204, 40, 104, 12], [396, 204, 40, 104, 12],
];

function dentro(px, py) {
  const cx = 256, cy = 256;
  const c = Math.cos(-ANGOLO), s = Math.sin(-ANGOLO);
  const x = (px - cx) * c - (py - cy) * s + cx;
  const y = (px - cx) * s + (py - cy) * c + cy;
  return FORME.some(([fx, fy, w, h, r]) => {
    const qx = Math.max(Math.abs(x - (fx + w / 2)) - (w / 2 - r), 0);
    const qy = Math.max(Math.abs(y - (fy + h / 2)) - (h / 2 - r), 0);
    return qx * qx + qy * qy <= r * r;
  });
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function blocco(tipo, dati) {
  const lun = Buffer.alloc(4); lun.writeUInt32BE(dati.length);
  const td = Buffer.concat([Buffer.from(tipo), dati]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([lun, td, crc]);
}

function png(dim) {
  const campioni = 4;
  const righe = Buffer.alloc(dim * (dim * 3 + 1));
  for (let y = 0; y < dim; y++) {
    righe[y * (dim * 3 + 1)] = 0;
    for (let x = 0; x < dim; x++) {
      let pieni = 0;
      for (let sy = 0; sy < campioni; sy++) for (let sx = 0; sx < campioni; sx++) {
        const px = ((x + (sx + 0.5) / campioni) / dim) * 512;
        const py = ((y + (sy + 0.5) / campioni) / dim) * 512;
        if (dentro(px, py)) pieni++;
      }
      const a = pieni / (campioni * campioni);
      const o = y * (dim * 3 + 1) + 1 + x * 3;
      for (let i = 0; i < 3; i++) righe[o + i] = Math.round(SFONDO[i] * (1 - a) + ACCENTO[i] * a);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(dim, 0); ihdr.writeUInt32BE(dim, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    blocco('IHDR', ihdr), blocco('IDAT', deflateSync(righe)), blocco('IEND', Buffer.alloc(0)),
  ]);
}

// Icona per il Mac: quadrato arrotondato con margine trasparente (griglia Apple 824/1024).
function pngMac() {
  const dim = 1024, campioni = 4, M = 100, L = 824, R = 185;
  const righe = Buffer.alloc(dim * (dim * 4 + 1));
  const inFondo = (x, y) => {
    const qx = Math.max(Math.abs(x - 512) - (L / 2 - R), 0);
    const qy = Math.max(Math.abs(y - 512) - (L / 2 - R), 0);
    return qx * qx + qy * qy <= R * R;
  };
  for (let y = 0; y < dim; y++) {
    righe[y * (dim * 4 + 1)] = 0;
    for (let x = 0; x < dim; x++) {
      let fondo = 0, accento = 0;
      for (let sy = 0; sy < campioni; sy++) for (let sx = 0; sx < campioni; sx++) {
        const px = x + (sx + 0.5) / campioni, py = y + (sy + 0.5) / campioni;
        if (!inFondo(px, py)) continue;
        fondo++;
        if (dentro(((px - M) / L) * 512, ((py - M) / L) * 512)) accento++;
      }
      const o = y * (dim * 4 + 1) + 1 + x * 4;
      const a = accento / Math.max(fondo, 1);
      for (let i = 0; i < 3; i++) righe[o + i] = Math.round(SFONDO[i] * (1 - a) + ACCENTO[i] * a);
      righe[o + 3] = Math.round((fondo / (campioni * campioni)) * 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(dim, 0); ihdr.writeUInt32BE(dim, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    blocco('IHDR', ihdr), blocco('IDAT', deflateSync(righe)), blocco('IEND', Buffer.alloc(0)),
  ]);
}
writeFileSync('app-mac/icona-1024.png', pngMac());

for (const d of [180, 192, 512]) writeFileSync(`public/icona-${d}.png`, png(d));
const rett = FORME.map(([x, y, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`).join('');
writeFileSync('public/icona.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0b0b0c"/><g fill="#d4ff3a" transform="rotate(-45 256 256)">${rett}</g></svg>\n`);
console.log('Icone create in public/');
