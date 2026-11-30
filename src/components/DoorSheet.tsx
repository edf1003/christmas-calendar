import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { config } from '../content/config';
import type { Door } from '../content/types';
import { formatDecember, visibleContent, type MadridNow } from '../lib/clock';
import { BlockRenderer } from './blocks/BlockRenderer';
import { FloatingHearts } from './FloatingHearts';

const weekdays = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

type Props = { door: Door | null; now: MadridNow; onClose: () => void };

export function DoorSheet({ door, now, onClose }: Props) {
  return <AnimatePresence>{door && <Sheet key={door.day} door={door} now={now} onClose={onClose} />}</AnimatePresence>;
}

function Sheet({ door, now, onClose }: { door: Door; now: MadridNow; onClose: () => void }) {
  const drag = useDragControls();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  return (
    <>
      <motion.div
        className="sheet-backdrop"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.section
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={onDragEnd}
      >
        <DoorContent
          door={door}
          now={now}
          onClose={onClose}
          closeRef={closeBtn}
          onHeaderPointerDown={(e) => drag.start(e)}
        />
      </motion.section>
    </>
  );
}

type ContentProps = {
  door: Door;
  now: MadridNow;
  onClose: () => void;
  closeRef?: RefObject<HTMLButtonElement>;
  /** Solo en la hoja: arrastrar la cabecera hacia abajo la cierra. */
  onHeaderPointerDown?: (e: ReactPointerEvent<HTMLElement>) => void;
};

/** Cabecera (día y fecha + cerrar) y bloques del día. Lo usan la hoja y el interior del regalo 3D. */
export function DoorContent({ door, now, onClose, closeRef, onHeaderPointerDown }: ContentProps) {
  const { blocks, nextPhaseAt } = visibleContent(door, now);
  const weekday = weekdays[new Date(Date.UTC(config.year, 11, door.day)).getUTCDay()];
  return (
    <>
      <header className="sheet-header" onPointerDown={onHeaderPointerDown} data-draggable={onHeaderPointerDown ? true : undefined}>
        {onHeaderPointerDown && <span className="sheet-handle" aria-hidden />}
        <div>
          <p className="kicker">{weekday}</p>
          <h2 id="sheet-title" className="sheet-title">
            {formatDecember(door.day)}
          </h2>
        </div>
        <button ref={closeRef} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      {(door.day === 20 || door.day === 24) && <FloatingHearts count={door.day === 24 ? 16 : 10} seed={door.day} />}
      <div className="sheet-body">
        {blocks.length ? (
          blocks.map((b, i) => <BlockRenderer key={i} block={b} day={door.day} />)
        ) : (
          <p className="sheet-empty">Esta sorpresa todavía se está preparando.</p>
        )}
        {nextPhaseAt && <p className="sheet-next">A las {nextPhaseAt} esta puerta trae algo más.</p>}
      </div>
    </>
  );
}
