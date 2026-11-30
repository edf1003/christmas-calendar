import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { config } from '../content/config';
import { introLetter } from '../content/introLetter';
import { plain } from '../lib/markdown';
import { FloatingHearts } from './FloatingHearts';
import { CLOSE_DURATION, GiftBoxScene, OPEN_DURATION, SHAKE_DURATION } from './GiftBoxScene';
import { GreenhouseAtmosphere } from './GreenhouseAtmosphere';

/**
 * closed → shaking → opening (animación 3D) → read (la carta 3D queda delante para leerla).
 * Al volver desde el calendario se empieza en 'closing': la apertura al revés hasta 'closed'.
 */
type Phase = 'closed' | 'shaking' | 'opening' | 'read' | 'closing';

/** Un toque corto cuenta como "pulsar"; si se mueve más que esto, es que estaba girando la vista. */
const TAP_MAX_DRIFT = 8;

/** Toques necesarios para abrir el regalo; los anteriores solo lo sacuden. */
const TAPS_TO_OPEN = 3;
const HINTS = ['Toca para abrir el regalo', '¡Otra vez!', 'Una más…'];

export function GiftBox({ onOpen, returning = false }: { onOpen: () => void; returning?: boolean }) {
  const [phase, setPhase] = useState<Phase>(returning ? 'closing' : 'closed');
  const [taps, setTaps] = useState(0);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const press = () => {
    if (phase !== 'closed') return;
    setTaps((n) => n + 1);
    setPhase('shaking');
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start) return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist <= TAP_MAX_DRIFT) press();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      press();
    }
  };

  useEffect(() => {
    if (phase === 'shaking') {
      const t = window.setTimeout(
        () => setPhase(taps >= TAPS_TO_OPEN ? 'opening' : 'closed'),
        SHAKE_DURATION * 1000,
      );
      return () => window.clearTimeout(t);
    }
    if (phase === 'opening') {
      const t = window.setTimeout(() => setPhase('read'), OPEN_DURATION * 1000);
      return () => window.clearTimeout(t);
    }
    if (phase === 'closing') {
      const t = window.setTimeout(() => setPhase('closed'), CLOSE_DURATION * 1000);
      return () => window.clearTimeout(t);
    }
  }, [phase, taps]);

  const closed = phase === 'closed';
  /** El título y la pista se ven mientras el regalo sigue cerrado; al tercer toque se desvanecen. */
  const waiting = closed || (phase === 'shaking' && taps < TAPS_TO_OPEN);

  return (
    <motion.main
      className="gift-screen"
      data-phase={phase}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      <GreenhouseAtmosphere />
      <FloatingHearts count={10} />

      {/* El lienzo ocupa toda la pantalla: la animación nunca queda recortada por márgenes. */}
      <div
        className="gift-stage"
        role={closed ? 'button' : undefined}
        tabIndex={closed ? 0 : -1}
        aria-label={closed ? 'Abrir el regalo' : undefined}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          camera={{ position: [0, 1.45, 3.15], fov: 32, near: 0.05, far: 30 }}
        >
          <GiftBoxScene stage={phase === 'read' ? 'opening' : phase} shakeLevel={taps} />
        </Canvas>
      </div>

      <motion.header
        className="gift-heading"
        animate={waiting ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: waiting ? 0.6 : 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <p className="kicker">Te han escrito algo</p>
        <h1 className="gift-title">Para {plain(config.recipientName)}</h1>
      </motion.header>

      <AnimatePresence>
        {waiting && (
          <motion.p
            key={`hint-${Math.min(taps, HINTS.length - 1)}`}
            className="gift-hint"
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
          >
            {HINTS[Math.min(taps, HINTS.length - 1)]}
          </motion.p>
        )}
        {phase === 'read' && (
          <motion.div
            key="next"
            className="gift-next"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <motion.button type="button" className="btn btn-gold" onClick={onOpen} whileTap={{ scale: 0.96 }}>
              Entrar al jardín →
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* La carta se lee en el 3D; aquí va el mismo texto para lectores de pantalla. */}
      <div className="sr-only" aria-live="polite">
        {phase === 'read' && (
          <>
            <h2>Para {plain(config.recipientName)}</h2>
            {introLetter.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              {introLetter.closing} {plain(config.senderName)}
            </p>
          </>
        )}
      </div>
    </motion.main>
  );
}
