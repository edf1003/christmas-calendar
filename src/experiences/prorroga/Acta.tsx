import { motion, useAnimate, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { acta } from '../../content/prorroga';
import { golpe, tecla } from '../../lib/sonido';
import { useStored } from '../../lib/storage';

const TODO = acta.hechos.join('\n');
/** La cita va subrayada con rotulador. */
const CITA = acta.hechos[1];

/** Día 25: el acta arbitral se escribe sola a máquina y termina con un sello. */
export default function Acta() {
  const quieto = useReducedMotion();
  const [vista, setVista] = useStored('acta-vista', false);
  const [papel, animar] = useAnimate<HTMLDivElement>();
  const dentro = useInView(papel, { once: true, amount: 0.3 });
  const [n, setN] = useState(quieto || vista ? TODO.length : 0);
  const empezo = useRef(false);
  const fin = n >= TODO.length;

  useEffect(() => {
    if (!dentro || fin) return;
    // más despacio al empezar y en cada punto, como quien teclea de verdad
    const c = TODO[n - 1];
    const ms = !empezo.current ? 900 : c === '\n' ? 420 : c === '.' || c === ':' ? 260 : 24 + (n % 5) * 7;
    empezo.current = true;
    const id = window.setTimeout(() => {
      if (n % 2 === 0) tecla();
      setN(n + 1);
    }, ms);
    return () => window.clearTimeout(id);
  }, [dentro, fin, n]);

  useEffect(() => {
    if (!fin || vista || quieto) return;
    const id = window.setTimeout(() => {
      golpe();
      setVista(true);
      void animar(papel.current, { x: [0, -5, 5, -3, 2, 0], y: [0, 4, -2, 1, 0, 0] }, { duration: 0.35 });
    }, 680);
    return () => window.clearTimeout(id);
  }, [fin, vista, quieto, animar, papel, setVista]);

  let resto = n;
  return (
    <div ref={papel} className="acta">
      <header>
        <span>{acta.numero}</span>
        <h3>Acta del partido</h3>
      </header>
      <dl>
        {acta.datos.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="acta-hechos" aria-label={acta.hechos.join(' ')}>
        {acta.hechos.map((h) => {
          const s = h.slice(0, Math.max(0, resto));
          const escribiendo = resto >= 0 && resto < h.length;
          const completa = resto >= h.length;
          resto -= h.length + 1;
          return (
            <p key={h} aria-hidden data-cita={h === CITA || undefined} data-completa={completa || undefined}>
              <span>
                {s}
                {escribiendo && !fin && <i />}
                <u>{h.slice(s.length)}</u>
              </span>
            </p>
          );
        })}
      </div>
      <footer>
        <div>
          <svg viewBox="0 0 150 46" aria-hidden>
            <motion.path
              d="M6 34C16 8 26 4 24 20S12 42 20 36 36 14 42 18s-10 20 0 16 12-16 18-16-6 18 2 16 10-18 16-15-4 17 4 14 8-13 14-12 0 12 8 10 14-8 32-16"
              initial={vista || quieto ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: fin ? 1 : 0, opacity: fin ? 1 : 0 }}
              transition={{ duration: 0.65, ease: 'easeInOut', opacity: { duration: 0.01 } }}
            />
          </svg>
          <small>{acta.firma}</small>
        </div>
        {fin && (
          <motion.strong
            className="acta-sello"
            initial={vista || quieto ? false : { scale: 3.4, opacity: 0, rotate: 8 }}
            animate={{ scale: 1, opacity: 1, rotate: -9 }}
            transition={{ duration: 0.2, delay: 0.5, ease: [0.7, 0, 1, 0.6] }}
          >
            {acta.sello}
          </motion.strong>
        )}
      </footer>
    </div>
  );
}
