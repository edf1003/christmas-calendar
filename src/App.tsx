import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useRef, useState } from 'react';
import { Calendar } from './components/Calendar';
import { DayGift } from './components/DayGift';
import type { TileRect } from './components/DayGiftScene';
import { DoorSheet } from './components/DoorSheet';
import { GiftBox } from './components/GiftBox';
import { PreviewBanner } from './components/PreviewBanner';
import { Toast, type ToastMsg } from './components/Toast';
import type { Door } from './content/types';
import { burst, grandFinale, originOf } from './lib/celebrate';
import { formatDecember, isOverview, isPreview } from './lib/clock';
import { Overview } from './components/Overview';
import { useStored, useStoredSet } from './lib/storage';
import { useNow } from './lib/useNow';

export default function App() {
  const now = useNow();
  // El regalo de bienvenida se ve la primera vez; después se entra directo al calendario.
  // Desde el calendario, "Cerrar" vuelve a él con la animación al revés.
  const [introSeen, setIntroSeen] = useStored<boolean>('intro-visto', false);
  const [returning, setReturning] = useState(false);
  const backToGift = useCallback(() => {
    setReturning(true);
    setIntroSeen(false);
  }, [setIntroSeen]);
  const opened = useStoredSet<number>('abiertas');
  const [current, setCurrent] = useState<Door | null>(null);
  const [toast, setToast] = useState<ToastMsg | null>(null);
  /** Regalo 3D en curso: se abre antes de mostrar el contenido (solo la primera vez). */
  const [gift, setGift] = useState<{ door: Door; rect: TileRect; color: string; mode: 'new' | 'reopen' } | null>(null);

  const markOpened = opened.add;
  const wasOpened = opened.has;
  const openDoor = useCallback(
    (door: Door, el: HTMLElement) => {
      // Cada casilla es un regalo 3D: se abre (la primera vez), entramos en él y al cerrar
      // vuelve a su sitio ya abierto (docs/regalos-3d.md).
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!isOverview && !reduced && el) {
        const r = el.getBoundingClientRect();
        setGift({
          door,
          rect: { x: r.left, y: r.top, width: r.width, height: r.height },
          color: getComputedStyle(el).getPropertyValue('--tile-tone').trim() || getComputedStyle(el).backgroundColor,
          mode: wasOpened(door.day) ? 'reopen' : 'new',
        });
        return;
      }
      // Solo se celebra la primera vez que se abre cada puerta.
      if (!wasOpened(door.day)) {
        if (door.day === 24) window.setTimeout(() => grandFinale(), 350);
        else burst(originOf(el));
      }
      markOpened(door.day);
      setCurrent(door);
    },
    [markOpened, wasOpened],
  );

  const lockedDoor = useCallback((door: Door) => {
    setToast({ id: Date.now(), text: `Se abre el ${formatDecember(door.day)}` });
  }, []);

  const giftRef = useRef(gift);
  giftRef.current = gift;
  const giftOpened = useCallback(() => {
    const g = giftRef.current;
    if (g) markOpened(g.door.day);
  }, [markOpened]);
  const giftClosed = useCallback(() => setGift(null), []);

  const closeDoor = useCallback(() => setCurrent(null), []);
  const clearToast = useCallback(() => setToast(null), []);

  return (
    <MotionConfig reducedMotion="user">
      {isPreview && <PreviewBanner />}
      <AnimatePresence mode="wait">
        {isOverview ? (
          <Overview key="overview" onOpen={openDoor} />
        ) : introSeen ? (
          <Calendar key="calendar" now={now} opened={opened.list} onOpen={openDoor} onLocked={lockedDoor} onClose={backToGift} />
        ) : (
          <GiftBox key="giftbox" returning={returning} onOpen={() => setIntroSeen(true)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {gift && (
          <motion.div key={gift.door.day} className="daygift-layer" exit={{ opacity: 0, transition: { duration: 0.25 } }}>
            <DayGift
              door={gift.door}
              now={now}
              rect={gift.rect}
              tileColor={gift.color}
              mode={gift.mode}
              onOpened={giftOpened}
              onClosed={giftClosed}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <DoorSheet door={current} now={now} onClose={closeDoor} />
      <Toast msg={toast} onDone={clearToast} />
    </MotionConfig>
  );
}
