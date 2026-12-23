import { motion, useAnimate, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';
import { silbato } from '../../content/prorroga';

/** Icono especial: entra rodando, frena y se pita solo cada pocos segundos hasta que lo toca. */
export function SilbatoFlotante({ onTocar }: { onTocar: () => void }) {
  const [ref, animar] = useAnimate();
  const quieto = useReducedMotion();

  // el estadio se descarga mientras ella mira el silbato: al tocarlo, ya está
  useEffect(() => void import('./Estadio').catch(() => undefined), []);

  useEffect(() => {
    if (quieto) return;
    let vivo = true;
    const espera = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
    (async () => {
      await espera(1500);
      while (vivo && ref.current) {
        ref.current.dataset.pita = '1';
        await animar('.silbato-pieza', { rotate: [0, -13, 11, -10, 9, -6, 4, 0], scale: [1, 1.12, 1.08, 1.12, 1.06, 1.1, 1.02, 1] }, { duration: 0.75 });
        if (ref.current) delete ref.current.dataset.pita;
        await espera(2300);
      }
    })().catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [animar, quieto, ref]);

  return (
    <motion.div className="silbato-capa" exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.25 }}>
      <motion.button
        ref={ref}
        type="button"
        className="silbato"
        onClick={onTocar}
        initial={quieto ? { opacity: 0 } : { x: '-110vw' }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 52, damping: 11, mass: 1 }}
        whileTap={{ scale: 0.95 }}
      >
        <motion.span className="silbato-bola" initial={quieto ? false : { rotate: -900 }} animate={{ rotate: 0 }} transition={{ type: 'spring', stiffness: 52, damping: 12 }}>
          <svg className="silbato-ondas" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="34" />
            <circle cx="50" cy="50" r="34" />
            <circle cx="50" cy="50" r="34" />
          </svg>
          <svg className="silbato-pieza" viewBox="0 0 64 64" aria-hidden>
            <defs>
              <linearGradient id="silbato-oro" x1="0" y1="0" x2="0.5" y2="1">
                <stop offset="0" stopColor="#fff0bf" />
                <stop offset="0.45" stopColor="#e7c477" />
                <stop offset="1" stopColor="#a87a2c" />
              </linearGradient>
            </defs>
            <path d="M43 13c5-6 13-5 13 0s-7 6-11 4" fill="none" stroke="#c23a50" strokeWidth="3" strokeLinecap="round" />
            <path d="M7 19h38a3 3 0 0 1 3 3v5.5A17 17 0 1 1 19.6 33H7a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z" fill="url(#silbato-oro)" />
            <path d="M22 19h10l-3.5 8h-6.5z" fill="#3a1f33" />
            <circle cx="33" cy="40" r="9.5" fill="#3a1f33" />
            <circle cx="33" cy="40" r="5" fill="#fff0bf" className="silbato-bolita" />
            <path d="M8 22.5h11" stroke="#fffbe8" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          </svg>
        </motion.span>
        <span className="silbato-texto">
          <strong>{silbato.titulo}</strong>
          <span>{silbato.texto}</span>
        </span>
      </motion.button>
    </motion.div>
  );
}
