import { useEffect, useRef } from 'react';
import { florDeTexto } from '../content/experiencias';
import { flowerGenes } from '../lib/seed';
import type { ExperienceProps } from './registry';

const GOLDEN = (137.508 * Math.PI) / 180;
const BLOOM_SECONDS = 2.5;
const MAX_SMALL = 10;

type Bloom = { x: number; y: number; R: number; n: number; hue: number; born: number; spin: number };

const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

/**
 * Flor de texto: girasol de Fibonacci donde cada punto es una letra de la frase.
 * Mismo día, misma flor. Un toque hace brotar otra pequeña donde toques.
 */
export default function FlorDeTexto({ day }: ExperienceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chars = Array.from(florDeTexto.frase.replace(/[\s.,;:!?¡¿…]/g, ''));
    const genes = flowerGenes(day);
    const blooms: Bloom[] = [];
    let W = 0;
    let H = 0;
    let raf = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const main = { x: W / 2, y: H / 2, R: Math.min(W, H) * 0.44, n: 340, hue: genes.hue, spin: 1 };
      if (blooms.length) Object.assign(blooms[0], main);
      else blooms.push({ ...main, born: performance.now() });
      if (reduced) draw(performance.now());
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const b of blooms) {
        const age = (now - b.born) / 1000;
        const grow = reduced ? 1 : easeOut(age / BLOOM_SECONDS);
        const breathe = reduced ? 1 : 1 + 0.025 * Math.sin(age * 1.3 + b.hue);
        const rot = reduced ? 0 : age * 0.04 * b.spin;
        const c = b.R / Math.sqrt(b.n);
        const visible = Math.floor(b.n * grow);
        const scale = b.R / 150;

        for (let i = visible - 1; i >= 0; i--) {
          const a = i * GOLDEN + rot;
          const r = c * Math.sqrt(i) * breathe;
          const t = r / b.R;
          // las últimas en salir aparecen con un pequeño fundido
          const fresh = Math.min(1, (visible - i) / 18);
          const size = Math.max(6, Math.round((7 + 13 * t) * scale));
          ctx.font = `600 ${size}px Fraunces, Georgia, serif`;
          ctx.globalAlpha = fresh;
          ctx.fillStyle = `hsl(${(b.hue + i * 0.4) % 360} 78% ${74 - t * 14}%)`;
          ctx.fillText(chars[i % chars.length] ?? '·', b.x + Math.cos(a) * r, b.y + Math.sin(a) * r);
        }
        ctx.globalAlpha = 1;

        // centro dorado
        if (grow > 0.05) {
          ctx.beginPath();
          ctx.arc(b.x, b.y, Math.max(2.5, 5 * scale * grow), 0, Math.PI * 2);
          ctx.fillStyle = '#e7c477';
          ctx.fill();
        }
      }
    };

    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (blooms.length > MAX_SMALL) blooms.splice(1, 1);
      blooms.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        R: Math.min(W, H) * (0.12 + Math.random() * 0.06),
        n: 90,
        hue: Math.floor(Math.random() * 360),
        born: performance.now(),
        spin: Math.random() < 0.5 ? -1.5 : 1.5,
      });
      if (reduced) draw(performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    canvas.addEventListener('pointerdown', onPointer);
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointer);
    };
  }, [day]);

  return (
    <div className="flor">
      <canvas ref={canvasRef} className="flor-canvas" aria-label={`Flor hecha con las letras de: ${florDeTexto.frase}`} />
      <p className="flor-frase">{florDeTexto.frase}</p>
      <p className="flor-pista">{florDeTexto.pista}</p>
    </div>
  );
}
