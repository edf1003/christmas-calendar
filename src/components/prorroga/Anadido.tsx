import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { doorByDay } from '../../content/doors';
import { anadido, ordenAnadido } from '../../content/prorroga';
import type { Door } from '../../content/types';
import { doorState, type MadridNow } from '../../lib/clock';
import { golpe, tic } from '../../lib/sonido';
import { DoorTile } from '../DoorTile';
import { Marcador } from './Marcador';

type Props = {
  now: MadridNow;
  opened: number[];
  /** Recién concedido: la página baja sola y las casillas salen de una en una. */
  estreno: boolean;
  onOpen: (door: Door, el: HTMLElement) => void;
  onLocked: (door: Door) => void;
  onRepetir: () => void;
};

const PASO = 330;

/** La ampliación del calendario: del 25 de diciembre al 1 de enero. */
export function Anadido({ now, opened, estreno, onOpen, onLocked, onRepetir }: Props) {
  const quieto = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [animado] = useState(estreno && !quieto);
  const [n, setN] = useState(animado ? 0 : 8);

  useEffect(() => {
    if (!estreno) return;
    const id = window.setTimeout(() => ref.current?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' }), 350);
    if (!animado) return () => window.clearTimeout(id);
    const ids = Array.from({ length: 8 }, (_, i) =>
      window.setTimeout(() => {
        setN(i + 1);
        if (i < 7) tic(i * 2);
        else golpe();
      }, 1500 + i * PASO),
    );
    return () => [id, ...ids].forEach((x) => window.clearTimeout(x));
  }, [estreno, animado, quieto]);

  const abiertas = opened.filter((d) => d > 24).length;

  return (
    <section ref={ref} className="anadido" aria-label={anadido.kicker}>
      <svg className="anadido-raya" data-dibuja={animado || undefined} viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden>
        <path d="M2 14 C 60 9, 120 18, 190 13 S 330 10, 398 14" />
      </svg>
      <motion.header className="anadido-cabecera" initial={animado ? { opacity: 0, y: 14 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.9 }}>
        <div>
          <p className="kicker">{anadido.kicker}</p>
          <h2>{anadido.titulo}</h2>
          <p className="calendar-subtitle">{abiertas ? `${abiertas} de 8 abiertas` : 'Del 25 de diciembre al 1 de enero'}</p>
        </div>
        <button type="button" className="anadido-marcador" onClick={onRepetir} aria-label="Volver a ver al árbitro">
          <Marcador texto={`+${n}`} cols={30} filas={18} />
        </button>
      </motion.header>

      <div className="grid grid-anadido">
        {ordenAnadido.map((day) => {
          const door = doorByDay.get(day)!;
          const i = day - 25;
          const abierta = opened.includes(day);
          const estado = doorState(day, now);
          return (
            <motion.div
              key={day}
              className={`hueco tile-${door.size}`}
              data-hueco={day}
              initial={animado ? { opacity: 0, scale: 0.2, rotate: i % 2 ? 9 : -9, y: 50 } : false}
              animate={n > i ? { opacity: 1, scale: 1, rotate: 0, y: 0 } : undefined}
              transition={{ type: 'spring', stiffness: 260, damping: 15 }}
            >
              {/* una puerta ya abierta no se cierra aunque el móvil cambie de zona horaria */}
              <DoorTile door={door} index={0} state={abierta && estado === 'locked' ? 'available' : estado} opened={abierta} onOpen={onOpen} onLocked={onLocked} />
            </motion.div>
          );
        })}
      </div>
      <button type="button" className="btn btn-ghost anadido-repetir" onClick={onRepetir}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v4.500h4.500" />
        </svg>
        {anadido.repetir}
      </button>
      <p className="calendar-footer">{anadido.pie}</p>
    </section>
  );
}
