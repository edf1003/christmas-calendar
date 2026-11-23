import { useEffect, useState } from 'react';
import { FlorQueSeAbre } from '../components/FlorQueSeAbre';
import { MiniFlower } from '../components/MiniFlower';
import { modoEstudio } from '../content/experiencias';
import { useStored } from '../lib/storage';

/** start: marca de inicio · pausedAt: si está en pausa, cuándo se pausó. */
type Session = { phase: 'focus' | 'break'; start: number; pausedAt?: number } | null;

const FOCUS_MS = modoEstudio.minutosEstudio * 60_000;
const BREAK_MS = modoEstudio.minutosDescanso * 60_000;
const RING = 2 * Math.PI * 92;

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * Pomodoro con una flor que crece. Se basa en marcas de tiempo guardadas,
 * así que sigue bien aunque se bloquee el móvil o se cierre la pestaña.
 */
export default function ModoEstudio() {
  const [session, setSession] = useStored<Session>('estudio-sesion', null);
  const [flowers, setFlowers] = useStored<number>('estudio-flores', 0);
  const [message, setMessage] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const running = !!session && session.pausedAt === undefined;

  // Reloj: solo mientras corre
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 500);
    const onVisible = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [running]);

  // Cambios de fase
  useEffect(() => {
    if (!session || session.pausedAt !== undefined) return;
    const elapsed = now - session.start;
    if (session.phase === 'focus' && elapsed >= FOCUS_MS) {
      setFlowers(flowers + 1);
      setMessage(modoEstudio.alTerminar[flowers % modoEstudio.alTerminar.length]);
      setSession({ phase: 'break', start: session.start + FOCUS_MS });
    } else if (session.phase === 'break' && elapsed >= BREAK_MS) {
      setSession(null);
      setMessage('Descanso terminado. Cuando quieras, otra.');
    }
  }, [now, session, flowers, setFlowers, setSession]);

  const start = () => {
    setMessage(null);
    setSession({ phase: 'focus', start: Date.now() });
  };

  const pause = () => {
    if (session) setSession({ ...session, pausedAt: Date.now() });
  };

  const resume = () => {
    if (!session?.pausedAt) return;
    setSession({ phase: session.phase, start: session.start + (Date.now() - session.pausedAt) });
  };

  const reset = () => {
    setSession(null);
    setMessage(null);
  };

  const total = session?.phase === 'break' ? BREAK_MS : FOCUS_MS;
  const at = session?.pausedAt ?? now;
  const elapsed = session ? Math.min(total, at - session.start) : 0;
  const progress = session ? elapsed / total : 0;
  const remaining = session ? total - elapsed : FOCUS_MS;
  // La flor crece durante el estudio y se queda abierta en el descanso
  const growth = session?.phase === 'break' ? 1 : progress;

  let label = `${modoEstudio.minutosEstudio} minutos`;
  if (session?.pausedAt !== undefined) label = 'En pausa';
  else if (session?.phase === 'break') label = 'Descanso';
  else if (session) label = 'Estudiando';

  return (
    <div className="estudio">
      <div className="estudio-reloj" data-phase={session?.phase ?? 'idle'} data-paused={session?.pausedAt !== undefined || undefined}>
        <svg className="estudio-anillo" viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="92" className="estudio-anillo-fondo" />
          <circle
            cx="100"
            cy="100"
            r="92"
            className="estudio-anillo-progreso"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
          />
        </svg>
        <div className="estudio-flor">
          <FlorQueSeAbre day={100 + flowers} progress={growth} size={164} />
        </div>
      </div>

      <div className="estudio-tiempo" aria-live="polite">
        <span className="estudio-fase">{label}</span>
        <strong>{mmss(remaining)}</strong>
      </div>

      {message && <p className="estudio-mensaje">{message}</p>}

      <div className="estudio-botones">
        {!session && (
          <button type="button" className="btn btn-gold" onClick={start}>
            Empezar
          </button>
        )}
        {session && running && session.phase === 'focus' && (
          <button type="button" className="btn btn-gold" onClick={pause}>
            Pausar
          </button>
        )}
        {session && !running && (
          <button type="button" className="btn btn-gold" onClick={resume}>
            Seguir
          </button>
        )}
        {session?.phase === 'break' && running && (
          <button type="button" className="btn btn-gold" onClick={start}>
            Saltar descanso y seguir
          </button>
        )}
        {session && (
          <button type="button" className="btn btn-ghost" onClick={reset}>
            Reiniciar
          </button>
        )}
      </div>

      <div className="estudio-coleccion">
        <span>
          {flowers === 0 ? 'Aún no hay flores de estudio' : flowers === 1 ? '1 flor de estudio' : `${flowers} flores de estudio`}
        </span>
        {flowers > 0 && (
          <div className="estudio-flores" aria-hidden>
            {Array.from({ length: Math.min(flowers, 24) }, (_, i) => (
              <MiniFlower key={i} day={100 + i} size={22} />
            ))}
          </div>
        )}
      </div>

      <p className="estudio-nota">Puedes bloquear el móvil: cuando vuelvas, sigue donde iba.</p>
    </div>
  );
}
