import { AnimatePresence, MotionConfig } from 'framer-motion';
import { useCallback, useState } from 'react';
import { Calendar } from './components/Calendar';
import { DoorSheet } from './components/DoorSheet';
import { Envelope } from './components/Envelope';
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
  const [envelopeSeen, setEnvelopeSeen] = useStored('sobre', false);
  const opened = useStoredSet<number>('abiertas');
  const [current, setCurrent] = useState<Door | null>(null);
  const [toast, setToast] = useState<ToastMsg | null>(null);

  const markOpened = opened.add;
  const wasOpened = opened.has;
  const openDoor = useCallback(
    (door: Door, el: HTMLElement) => {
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

  const closeDoor = useCallback(() => setCurrent(null), []);
  const clearToast = useCallback(() => setToast(null), []);

  return (
    <MotionConfig reducedMotion="user">
      {isPreview && <PreviewBanner />}
      <AnimatePresence mode="wait">
        {isOverview ? (
          <Overview key="overview" onOpen={openDoor} />
        ) : envelopeSeen ? (
          <Calendar key="calendar" now={now} opened={opened.list} onOpen={openDoor} onLocked={lockedDoor} />
        ) : (
          <Envelope key="envelope" onOpen={() => setEnvelopeSeen(true)} />
        )}
      </AnimatePresence>
      <DoorSheet door={current} now={now} onClose={closeDoor} />
      <Toast msg={toast} onDone={clearToast} />
    </MotionConfig>
  );
}
