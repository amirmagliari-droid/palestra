import { useEffect, useRef } from 'react';

// Coriandoli a schermo intero: si lanciano da ovunque con lanciaCoriandoli().
const COLORI = ['#d4ff3a', '#ffffff', '#ff2d46', '#5be38a', '#7cc7ff', '#ffd25a'];
let lancia: ((forza?: number) => void) | null = null;
export function lanciaCoriandoli(forza = 1) { lancia?.(forza); }

interface Pezzo { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; vita: number }

export function Coriandoli() {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = tela.current!;
    const ctx = c.getContext('2d')!;
    let pezzi: Pezzo[] = [];
    let raf = 0;
    const dimensiona = () => {
      const d = devicePixelRatio || 1;
      c.width = innerWidth * d; c.height = innerHeight * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    dimensiona();
    addEventListener('resize', dimensiona);
    const giro = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      pezzi = pezzi.filter((p) => p.vita > 0 && p.y < innerHeight + 40);
      for (const p of pezzi) {
        p.vy += 0.16; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vita -= 1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.globalAlpha = Math.min(1, p.vita / 40);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 2)), p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        ctx.restore();
      }
      raf = pezzi.length ? requestAnimationFrame(giro) : 0;
    };
    lancia = (forza = 1) => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const n = Math.round(140 * forza);
      for (let i = 0; i < n; i++) {
        const sinistra = i % 2 === 0;
        pezzi.push({
          x: sinistra ? -10 : innerWidth + 10, y: innerHeight * 0.55,
          vx: (sinistra ? 1 : -1) * (5 + Math.random() * 9), vy: -(9 + Math.random() * 10),
          r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
          w: 6 + Math.random() * 6, h: 9 + Math.random() * 8,
          c: COLORI[i % COLORI.length], vita: 160 + Math.random() * 80,
        });
      }
      if (!raf) raf = requestAnimationFrame(giro);
    };
    return () => { lancia = null; cancelAnimationFrame(raf); removeEventListener('resize', dimensiona); };
  }, []);
  return <canvas ref={tela} className="coriandoli" aria-hidden="true" />;
}
