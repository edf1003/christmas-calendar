import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { matriz, mezclar, pintarLed, type Matriz } from './led';

type Props = { texto: string; cols?: number; filas?: number; className?: string; label?: string };

/** Marcador LED plano. Cuando cambia el texto, los puntos se van apagando y encendiendo. */
export function Marcador({ texto, cols = 40, filas = 20, className = '', label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const actual = useRef<Matriz>(new Float32Array(cols * filas));
  const quieto = useReducedMotion();

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const k = 10;
    c.width = cols * k;
    c.height = filas * k;
    let id = 0;
    let vivo = true;
    const ir = () => {
      if (!vivo) return;
      const a = actual.current;
      const b = matriz(texto, cols, filas);
      const t0 = performance.now();
      const paso = () => {
        const p = quieto ? 1 : Math.min(1, (performance.now() - t0) / 420);
        actual.current = mezclar(a, b, p);
        pintarLed(g, c.width, c.height, actual.current, cols, filas);
        if (p < 1) id = requestAnimationFrame(paso);
      };
      paso();
    };
    pintarLed(g, c.width, c.height, actual.current, cols, filas);
    document.fonts.load('700 40px "DM Sans"').then(ir, ir);
    return () => {
      vivo = false;
      cancelAnimationFrame(id);
    };
  }, [texto, cols, filas, quieto]);

  return <canvas ref={ref} className={`marcador ${className}`} role="img" aria-label={label ?? texto} style={{ aspectRatio: `${cols} / ${filas}` }} />;
}
