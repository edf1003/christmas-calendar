import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parlamento } from '../../content/experiencias';
import { burst, originOf } from '../../lib/celebrate';
import { isOverview } from '../../lib/clock';

const ROWS = 12;
const INNER = 0.38;
const VOTE_MS = 2600; // lo que tarda la oleada de votos

type Seat = { x: number; y: number; delay: number };

/** Escaños en semicírculo, repartidos por filas en proporción a su radio. */
function layout(total: number): Seat[] {
  const radii = Array.from({ length: ROWS }, (_, i) => INNER + ((1 - INNER) * i) / (ROWS - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const counts = radii.map((r) => Math.round((total * r) / sum));
  counts[ROWS - 1] += total - counts.reduce((a, b) => a + b, 0);

  const seats: Seat[] = [];
  radii.forEach((r, i) => {
    const n = counts[i];
    for (let k = 0; k < n; k++) {
      const theta = Math.PI - (Math.PI * (k + 0.5)) / n; // de izquierda (π) a derecha (0)
      seats.push({
        x: r * Math.cos(theta),
        y: -r * Math.sin(theta),
        delay: ((Math.PI - theta) / Math.PI) * VOTE_MS + i * 12,
      });
    }
  });
  return seats;
}

/** Día 15: votación en el Parlamento Europeo. Todos los escaños votan a favor. */
export default function Parlamento() {
  const seats = useMemo(() => layout(parlamento.escanos), []);
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setStarted(true);
      setCount(parlamento.escanos);
      setDone(true);
      return;
    }
    let raf = 0;
    const startAt = performance.now() + 500;
    const t0 = window.setTimeout(() => setStarted(true), 500);
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - startAt) / (VOTE_MS + 300)));
      setCount(Math.round(parlamento.escanos * p));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setDone(true);
        if (!isOverview) burst(originOf(box.current));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(t0);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="parlamento" ref={box}>
      <p className="parlamento-cabecera">
        <span className="parlamento-estrellas" aria-hidden>
          ★
        </span>
        {parlamento.titulo}
      </p>
      <p className="parlamento-propuesta">{parlamento.propuesta}</p>

      <svg className="parlamento-hemiciclo" viewBox="-1.05 -1.05 2.1 1.12" aria-label={`${count} votos a favor`}>
        {seats.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={0.019}
            className={started ? 'escano is-voto' : 'escano'}
            style={{ animationDelay: `${s.delay}ms` }}
          />
        ))}
      </svg>

      <div className="parlamento-marcador">
        <div>
          <strong className="parlamento-si">{count}</strong>
          <small>a favor</small>
        </div>
        <div>
          <strong>0</strong>
          <small>en contra</small>
        </div>
        <div>
          <strong>0</strong>
          <small>abstenciones</small>
        </div>
      </div>

      <div className="parlamento-resultado" data-visible={done || undefined}>
        <span>{parlamento.resultado}</span>
        {done && (
          <motion.span
            className="parlamento-sello"
            initial={{ scale: 2.4, opacity: 0, rotate: 0 }}
            animate={{ scale: 1, opacity: 0.95, rotate: -10 }}
            transition={{ type: 'spring', damping: 14, stiffness: 300, delay: 0.25 }}
          >
            {parlamento.sello}
          </motion.span>
        )}
      </div>
    </div>
  );
}
