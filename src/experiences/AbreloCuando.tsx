import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { config } from '../content/config';
import { abreloCuando } from '../content/experiencias';
import { plain } from '../lib/markdown';
import { useStoredSet } from '../lib/storage';

/** Día 13: cuatro sobres para momentos concretos. Al abrir uno sale su carta; se quedan abiertos. */
export default function AbreloCuando() {
  const opened = useStoredSet<number>('sobres-abiertos');
  const [current, setCurrent] = useState<number | null>(null);

  const open = (i: number) => {
    opened.add(i);
    setCurrent(i);
  };

  return (
    <div className="sobres">
      <div className="sobres-grid">
        {abreloCuando.map((s, i) => {
          const isOpen = opened.has(i);
          return (
            <button
              key={i}
              type="button"
              className="sobre"
              data-open={isOpen || undefined}
              data-active={current === i || undefined}
              onClick={() => open(i)}
              aria-label={`Ábrelo cuando ${s.cuando}`}
            >
              <span className="sobre-fondo" aria-hidden />
              {/* la carta asoma cuando el sobre ya está abierto */}
              <span className="sobre-papel" aria-hidden />
              <span className="sobre-bolsillo" aria-hidden />
              <span className="sobre-solapa" aria-hidden />
              {!isOpen && <span className="sobre-lacre" aria-hidden />}
              <span className="sobre-frente">
                <small>Ábrelo cuando</small>
                {s.cuando}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {current !== null && (
          <motion.article
            key={current}
            className="carta-papel"
            initial={{ opacity: 0, y: 40, rotate: -2, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, rotate: -0.6, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: 'spring', damping: 22, stiffness: 220 }}
          >
            <p className="carta-papel-titulo">Ábrelo cuando {abreloCuando[current].cuando}</p>
            <p className="carta-papel-texto">{abreloCuando[current].texto}</p>
            <p className="carta-papel-firma">{plain(config.senderName)}</p>
            <button type="button" className="carta-papel-guardar" onClick={() => setCurrent(null)}>
              Guardar en su sobre
            </button>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
