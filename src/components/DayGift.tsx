import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { Door } from '../content/types';
import { bloom, burst, grandFinale, hearts } from '../lib/celebrate';
import type { MadridNow } from '../lib/clock';
import { CAM_FOV, CAM_Z, DayGiftScene, giftColors, type OpenStyle, type TileRect } from './DayGiftScene';
import { DoorContent } from './DoorSheet';

/** Por si algo falla: nunca se queda el regalo sin abrir más de esto, una vez empezada la apertura. */
const SAFETY_MS = 8000;
/** El regalo llega al centro y espera; cada toque lo sacude y el tercero lo abre. */
const TAPS_TO_OPEN = 3;
const SHAKE_MS = 480;
const TAP_MAX_DRIFT = 8;
const HINTS = ['Toca para abrir el regalo', '¡Otra vez!', 'Una más…'];
/** Cuando el despegue ya ha terminado y se puede leer la pista. */
const HINT_DELAY_MS = 800;

const center = { x: 0.5, y: 0.5 };

function celebrate(style: OpenStyle, day: number) {
  if (day === 24) {
    grandFinale();
    return;
  }
  if (style === 'hearts') {
    hearts(center);
    bloom(center);
  } else if (style === 'pop') {
    burst(center);
    window.setTimeout(() => burst({ x: 0.5, y: 0.45 }), 120);
  } else {
    burst(center);
  }
}

type Props = {
  door: Door;
  now: MadridNow;
  rect: TileRect;
  tileColor: string;
  /** 'new' = primera vez (se abre con su estilo y confeti); 'reopen' = entra directo. */
  mode: 'new' | 'reopen';
  /** Ya estamos dentro del regalo: la casilla puede marcarse como abierta. */
  onOpened: () => void;
  /** El regalo ha vuelto a su casilla: se puede quitar la capa. */
  onClosed: () => void;
};

type Phase = 'opening' | 'inside' | 'leaving';

/**
 * El regalo de un día, de principio a fin (docs/regalos-3d.md):
 * despega de la casilla → espera tres toques → se abre → la cámara entra en la caja y su
 * fondo de terciopelo ocupa la pantalla → ahí dentro está el contenido → al cerrar, sale
 * de la caja y vuelve volando a su casilla, ya abierta.
 */
export function DayGift({ door, now, rect, tileColor, mode, onOpened, onClosed }: Props) {
  const [phase, setPhase] = useState<Phase>('opening');
  const [hint, setHint] = useState(false);
  const [taps, setTaps] = useState(0);
  const [shaking, setShaking] = useState(false);
  const opened = useRef(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const colors = useMemo(() => giftColors(tileColor, door.day), [tileColor, door.day]);
  // La capa empieza debajo de la banda de revisión (si la hay): la casilla se mide desde ahí.
  const localRect = useMemo(() => {
    const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--preview-h')) || 0;
    return { ...rect, y: rect.y - offset };
  }, [rect]);
  const armed = mode === 'reopen' || taps >= TAPS_TO_OPEN;
  const waitingTap = phase === 'opening' && mode === 'new' && taps < TAPS_TO_OPEN;

  const enter = useCallback(() => {
    setPhase((p) => (p === 'opening' ? 'inside' : p));
    if (!opened.current) {
      opened.current = true;
      onOpened();
    }
  }, [onOpened]);

  const close = useCallback(() => setPhase((p) => (p === 'inside' ? 'leaving' : p)), []);

  const press = useCallback(() => {
    if (!waitingTap || shaking) return;
    const next = taps + 1;
    setTaps(next);
    if (next < TAPS_TO_OPEN) setShaking(true);
  }, [waitingTap, shaking, taps]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    if (!start || !waitingTap) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) <= TAP_MAX_DRIFT) press();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      press();
    }
  };

  const onReveal = useCallback(
    (style: OpenStyle) => {
      if (mode === 'new' && !opened.current) celebrate(style, door.day);
    },
    [mode, door.day],
  );

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (mode === 'reopen') return;
    const h = window.setTimeout(() => setHint(true), HINT_DELAY_MS);
    stageRef.current?.focus({ preventScroll: true });
    return () => window.clearTimeout(h);
  }, [mode]);

  useEffect(() => {
    if (!shaking) return;
    const t = window.setTimeout(() => setShaking(false), SHAKE_MS);
    return () => window.clearTimeout(t);
  }, [shaking, taps]);

  useEffect(() => {
    if (!armed) return;
    const safety = window.setTimeout(enter, SAFETY_MS);
    return () => window.clearTimeout(safety);
  }, [armed, enter]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && phase === 'inside') close();
    };
    document.addEventListener('keydown', onKey);
    if (phase === 'inside') closeBtn.current?.focus({ preventScroll: true });
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, close]);

  const inside = phase === 'inside';
  const velvetBg = `radial-gradient(120% 90% at 50% 42%, ${colors.velvetLight} 0%, ${colors.velvet} 58%, #07030a 100%)`;

  return (
    <div className="daygift" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-phase={phase}>
      {/* el calendario se oscurece mientras el regalo está fuera de su casilla */}
      <motion.div
        className="daygift-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'leaving' ? 0 : 1 }}
        transition={phase === 'leaving' ? { duration: 0.7, delay: 0.85 } : { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
      />

      <div
        ref={stageRef}
        className="daygift-stage"
        role={waitingTap ? 'button' : undefined}
        tabIndex={waitingTap ? 0 : -1}
        aria-label={waitingTap ? 'Abrir el regalo' : undefined}
        onPointerDown={waitingTap ? onPointerDown : undefined}
        onPointerUp={waitingTap ? onPointerUp : undefined}
        onKeyDown={waitingTap ? onKeyDown : undefined}
      >
        <Canvas
          dpr={[1, 2]}
          frameloop={inside ? 'never' : 'always'}
          gl={{ alpha: true, antialias: true }}
          camera={{ position: [0, 0, CAM_Z], fov: CAM_FOV, near: 0.1, far: 60 }}
        >
          <DayGiftScene
            day={door.day}
            size={door.size}
            tileColor={tileColor}
            rect={localRect}
            mode={mode}
            taps={taps}
            armed={armed}
            leaving={phase === 'leaving'}
            onReveal={onReveal}
            onInside={enter}
            onLeft={onClosed}
          />
        </Canvas>
      </div>

      {/* el fondo de la caja, ya a pantalla completa: aquí dentro vive el contenido */}
      <motion.div
        className="giftinside-bg"
        style={{ background: velvetBg }}
        initial={{ opacity: 0 }}
        animate={{ opacity: inside ? 1 : 0 }}
        transition={{ duration: inside ? 0.35 : 0.3 }}
      />

      <AnimatePresence>
        {inside && (
          <motion.section
            key="inside"
            className="giftinside"
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16, transition: { duration: 0.28 } }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="giftinside-card">
              <DoorContent door={door} now={now} onClose={close} closeRef={closeBtn} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {waitingTap && (hint || taps > 0) && (
          <motion.p
            key={`hint-${taps}`}
            className="daygift-skip"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            transition={{ duration: 0.45 }}
          >
            {HINTS[Math.min(taps, HINTS.length - 1)]}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
