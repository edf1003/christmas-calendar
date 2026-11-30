import { motion } from 'framer-motion';
import { config } from '../content/config';
import { doorByDay, gridOrder } from '../content/doors';
import type { Door } from '../content/types';
import { daysUntil, doorState, type MadridNow } from '../lib/clock';
import { plain } from '../lib/markdown';
import { DoorTile } from './DoorTile';

type Props = {
  now: MadridNow;
  opened: number[];
  onOpen: (door: Door, el: HTMLElement) => void;
  onLocked: (door: Door) => void;
};

export function Calendar({ now, opened, onOpen, onLocked }: Props) {
  const untilFirst = daysUntil(1, now);
  const firstLocked = doorState(1, now) === 'locked';
  const flowers = opened.length;

  let subtitle: string;
  if (firstLocked) subtitle = untilFirst === 1 ? 'Mañana se abre la primera puerta' : `Faltan ${untilFirst} días para la primera puerta`;
  else if (flowers === 24) subtitle = 'Todos los regalos abiertos';
  else subtitle = flowers === 1 ? '1 regalo abierto de 24' : `${flowers} regalos abiertos de 24`;

  return (
    <motion.main className="calendar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
      <motion.header
        className="calendar-header"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <p className="kicker">Diciembre {config.year}</p>
        <h1 className="calendar-title">Para {plain(config.recipientName)}</h1>
        <p className="calendar-subtitle">{subtitle}</p>
      </motion.header>

      <motion.div
        className="grid"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        {gridOrder.map((day, i) => {
          const door = doorByDay.get(day);
          if (!door) return null;
          return (
            <DoorTile
              key={day}
              door={door}
              index={i}
              state={doorState(day, now)}
              opened={opened.includes(day)}
              onOpen={onOpen}
              onLocked={onLocked}
            />
          );
        })}
      </motion.div>

      <footer className="calendar-footer">Cada puerta se abre a medianoche. Ninguna caduca.</footer>
    </motion.main>
  );
}
