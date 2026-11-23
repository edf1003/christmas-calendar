import { motion, useAnimate } from 'framer-motion';
import type { Door } from '../content/types';
import type { DoorState } from '../lib/clock';
import { MiniFlower } from './MiniFlower';

type Props = {
  door: Door;
  state: DoorState;
  opened: boolean;
  index: number;
  onOpen: (door: Door, el: HTMLElement) => void;
  onLocked: (door: Door) => void;
};

export function DoorTile({ door, state, opened, index, onOpen, onLocked }: Props) {
  const [scope, animate] = useAnimate();
  const locked = state === 'locked';

  const tap = () => {
    if (locked) {
      animate(scope.current, { x: [0, -7, 7, -5, 5, -2, 0] }, { duration: 0.42 });
      onLocked(door);
      return;
    }
    onOpen(door, scope.current);
  };

  const label = locked
    ? `Puerta ${door.day}, cerrada`
    : `Puerta ${door.day}${state === 'today' ? ', hoy' : ''}${opened ? ', abierta' : ''}`;

  return (
    <motion.button
      ref={scope}
      type="button"
      className={`tile tile-${door.size} tone-${door.day % 5}`}
      data-state={state}
      data-opened={opened || undefined}
      data-final={door.day === 24 || undefined}
      onClick={tap}
      aria-label={label}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.03 * index, duration: 0.4, ease: 'easeOut' }}
      whileTap={locked ? undefined : { scale: 0.96 }}
    >
      <span className="tile-day">{door.day}</span>

      {opened && !locked && (
        <span
          className="tile-flower"
          style={{
            // Cada flor gira a su ritmo: entre 14 y 30 s por vuelta, alternando el sentido.
            animationDuration: `${14 + ((door.day * 7) % 17)}s`,
            animationDirection: door.day % 2 ? 'normal' : 'reverse',
          }}
        >
          <MiniFlower day={door.day} size={door.size === 'xl' ? 88 : door.size === 's' ? 36 : 52} />
        </span>
      )}

      {locked && (
        <svg className="tile-lock" viewBox="0 0 24 24" aria-hidden>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" />
        </svg>
      )}

      {state === 'today' && !opened && <span className="tile-today">Hoy</span>}

      {door.day === 24 && (
        <svg className="tile-bow" viewBox="0 0 64 40" aria-hidden>
          <path d="M32 20C22 4 6 6 8 18s18 8 24 2z" />
          <path d="M32 20C42 4 58 6 56 18s-18 8-24 2z" />
          <path d="M30 22l-8 16 6-2 4 4 2-16zM34 22l8 16-6-2-4 4-2-16z" />
          <circle cx="32" cy="20" r="5" />
        </svg>
      )}
    </motion.button>
  );
}
