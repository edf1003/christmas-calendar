import { AnimatePresence, motion, useAnimate } from 'framer-motion';
import { useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { Block } from '../../content/types';
import { hearts, originOf } from '../../lib/celebrate';
import { useStored } from '../../lib/storage';
import { BlockRenderer } from './BlockRenderer';

type Props = { id: string; code: string; prompt: string; hint?: string; blocks: Block[]; day: number };

/** Una rueda de la combinación: flechas, arrastre vertical o teclado. */
function Wheel({ value, index, onChange }: { value: number; index: number; onChange: (v: number) => void }) {
  const [dir, setDir] = useState(1);
  const drag = useRef<number | null>(null);

  const step = (d: 1 | -1) => {
    setDir(d);
    onChange((value + d + 10) % 10);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current === null) return;
    const dy = e.clientY - drag.current;
    if (Math.abs(dy) > 22) {
      step(dy < 0 ? 1 : -1);
      drag.current = e.clientY;
    }
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <div className="rueda">
      <button type="button" className="rueda-btn" onClick={() => step(1)} aria-label={`Subir la cifra ${index + 1}`}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
      <div
        className="rueda-ventana"
        role="spinbutton"
        tabIndex={0}
        aria-label={`Cifra ${index + 1}`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={9}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <span className="rueda-vecino is-top" aria-hidden>
          {(value + 9) % 10}
        </span>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.span
            key={value}
            className="rueda-num"
            custom={dir}
            initial={{ y: dir * 34, opacity: 0, rotateX: dir * -60 }}
            animate={{ y: 0, opacity: 1, rotateX: 0 }}
            exit={{ y: dir * -34, opacity: 0, rotateX: dir * 60 }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
        <span className="rueda-vecino is-bottom" aria-hidden>
          {(value + 1) % 10}
        </span>
      </div>
      <button type="button" className="rueda-btn" onClick={() => step(-1)} aria-label={`Bajar la cifra ${index + 1}`}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}

/**
 * Candado con combinación (día 3). Se elige el código con las ruedas y se pulsa "Abrir":
 * si es correcto, el arco salta, el candado cae y aparece lo que guardaba. Se queda abierto.
 */
export function CandadoBlock({ id, code, prompt, hint, blocks, day }: Props) {
  const [unlocked, setUnlocked] = useStored<boolean>(`candado-${id}`, false);
  const [digits, setDigits] = useState<number[]>(() => code.split('').map(() => 0));
  const [opening, setOpening] = useState(false);
  const [misses, setMisses] = useState(0);
  const [scope, animate] = useAnimate();

  const tryOpen = (el: HTMLElement) => {
    if (opening) return;
    if (digits.join('') === code) {
      setOpening(true);
      window.setTimeout(() => hearts(originOf(el)), 260);
      window.setTimeout(() => setUnlocked(true), 1100);
    } else {
      setMisses((m) => m + 1);
      animate(scope.current, { x: [0, -12, 12, -8, 8, -3, 0], rotate: [0, -2, 2, -1, 1, 0, 0] }, { duration: 0.5 });
    }
  };

  return (
    <div className="block candado">
      <AnimatePresence mode="wait" initial={false}>
        {!unlocked ? (
          <motion.div
            key="lock"
            className="candado-lock"
            data-opening={opening || undefined}
            exit={{ opacity: 0, y: 60, rotate: 14, scale: 0.9, transition: { duration: 0.45, ease: [0.5, 0, 0.75, 0] } }}
          >
            <div ref={scope} className="candado-pieza">
              <svg className="candado-arco" viewBox="0 0 120 80" aria-hidden>
                <defs>
                  <linearGradient id={`arco-${id}`} x1="0" x2="1">
                    <stop offset="0" stopColor="#8f6a2a" />
                    <stop offset="0.45" stopColor="#f3dc9e" />
                    <stop offset="1" stopColor="#9c7631" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M30 80 V42 a30 30 0 0 1 60 0 V80"
                  fill="none"
                  stroke={`url(#arco-${id})`}
                  strokeWidth="13"
                  strokeLinecap="round"
                  style={{ originX: '25%', originY: '100%' }}
                  animate={opening ? { y: [-0, -22, -18], rotate: [0, 0, -24] } : { y: 0, rotate: 0 }}
                  transition={{ duration: 0.6, times: [0, 0.55, 1], ease: 'easeOut' }}
                />
              </svg>
              <div className="candado-cuerpo">
                <span className="candado-brillo" aria-hidden />
                <p className="candado-prompt">{prompt}</p>
                <div className="candado-ruedas">
                  {digits.map((v, i) => (
                    <Wheel
                      key={i}
                      index={i}
                      value={v}
                      onChange={(nv) => setDigits((d) => d.map((x, j) => (j === i ? nv : x)))}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-gold candado-abrir"
                  onClick={(e) => tryOpen(e.currentTarget)}
                  disabled={opening}
                >
                  {opening ? '¡Abierto!' : 'Abrir'}
                </button>
              </div>
            </div>
            <AnimatePresence>
              {misses > 0 && !opening && (
                <motion.p
                  key={misses}
                  className="candado-pista"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {misses === 1 || !hint ? 'Ese no es. Prueba otra vez.' : hint}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            key="inside"
            className="candado-contenido"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {blocks.map((b, i) => (
              <BlockRenderer key={i} block={b} day={day} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
