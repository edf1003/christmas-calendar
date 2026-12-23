import { motion, useReducedMotion } from 'framer-motion';

/** Foto en papel que cae sobre la mesa y se queda un poco torcida. */
export function Polaroid({ src, pie, giro = -3, espera = 0 }: { src: string; pie?: string; giro?: number; espera?: number }) {
  const quieto = useReducedMotion();
  return (
    <motion.figure
      className="polaroid"
      initial={quieto ? { rotate: giro } : { opacity: 0, y: -70, scale: 1.25, rotate: giro * -3 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: giro }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ type: 'spring', stiffness: 150, damping: 15, delay: espera }}
    >
      <img src={src} alt="" loading="lazy" />
      {pie && <figcaption>{pie}</figcaption>}
    </motion.figure>
  );
}
