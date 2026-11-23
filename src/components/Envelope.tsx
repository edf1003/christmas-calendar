import { motion } from 'framer-motion';
import { useState, type MouseEvent } from 'react';
import { config } from '../content/config';
import { hearts, originOf } from '../lib/celebrate';
import { plain } from '../lib/markdown';
import { FloatingHearts } from './FloatingHearts';

export function Envelope({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);

  const open = (e: MouseEvent<HTMLButtonElement>) => {
    if (opening) return;
    setOpening(true);
    hearts(originOf(e.currentTarget));
    window.setTimeout(onOpen, 1500);
  };

  return (
    <motion.main
      className="envelope-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.5 } }}
    >
      <FloatingHearts count={12} />
      <p className="kicker">Te han escrito algo</p>
      <h1 className="envelope-title">Para {plain(config.recipientName)}</h1>

      <div className="envelope" data-opening={opening || undefined}>
        <motion.div
          className="envelope-letter"
          initial={false}
          animate={opening ? { y: -90, opacity: 1 } : { y: 0, opacity: 0 }}
          transition={{ delay: 0.55, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <span>Diciembre {config.year}</span>
          <strong>24 flores</strong>
        </motion.div>
        <div className="envelope-back" />
        <div className="envelope-pocket" />
        <motion.div
          className="envelope-flap"
          initial={false}
          animate={{ rotateX: opening ? 180 : 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: 'easeInOut' }}
        />
        <motion.button
          type="button"
          className="seal"
          onClick={open}
          aria-label="Romper el sello"
          whileTap={{ scale: 0.92 }}
          animate={opening ? { scale: [1, 1.15, 0], rotate: [0, -8, 20], opacity: [1, 1, 0] } : { scale: [1, 1.04, 1] }}
          transition={opening ? { duration: 0.45 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg viewBox="-50 -50 100 100" aria-hidden>
            {Array.from({ length: 6 }, (_, i) => (
              <ellipse key={i} cy={-17} rx={8} ry={15} transform={`rotate(${i * 60})`} />
            ))}
            <circle r={7} />
          </svg>
        </motion.button>
      </div>

      <motion.p className="envelope-hint" animate={{ opacity: opening ? 0 : 1 }}>
        Toca el sello para abrirlo
      </motion.p>
    </motion.main>
  );
}
