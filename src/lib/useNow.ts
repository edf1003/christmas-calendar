import { useEffect, useState } from 'react';
import { currentMadrid, msToNextMinute, simulatedNow, type MadridNow } from './clock';

/** Hora de Madrid que se refresca cada minuto y al volver a la pestaña. */
export function useNow(): MadridNow {
  const [now, setNow] = useState(currentMadrid);

  useEffect(() => {
    if (simulatedNow) return;
    let timer: number;
    const tick = () => {
      setNow(currentMadrid());
      timer = window.setTimeout(tick, msToNextMinute());
    };
    timer = window.setTimeout(tick, msToNextMinute());
    const onVisible = () => document.visibilityState === 'visible' && setNow(currentMadrid());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return now;
}
