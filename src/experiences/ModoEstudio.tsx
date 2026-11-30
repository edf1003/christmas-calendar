import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { FlorQueSeAbre } from '../components/FlorQueSeAbre';
import { MiniFlower } from '../components/MiniFlower';
import { modoEstudio } from '../content/experiencias';
import { hearts, originOf } from '../lib/celebrate';
import { isPreview } from '../lib/clock';
import { useStored } from '../lib/storage';

const PREMIOS = modoEstudio.premios;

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
  /** Cuántos premios ha abierto ya (uno por cada tema terminado). */
  const [seen, setSeen] = useStored<number>('estudio-premio-visto', 0);
  /** Premio que se está viendo ahora mismo (índice en PREMIOS). */
  const [viewing, setViewing] = useState<number | null>(null);
  const pending = flowers > seen;
  // En la ruta de revisión se ven todos los premios, sin tener que estudiar
  const opened = isPreview ? PREMIOS.length : Math.min(seen, PREMIOS.length);

  const openPrize = (el: HTMLElement) => {
    // se abren en orden, uno por tema: si hay varios pendientes, el botón sigue para el siguiente
    setViewing(seen % PREMIOS.length);
    setSeen(seen + 1);
    hearts(originOf(el));
  };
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

      {/* el premio del descanso: algo mío por cada tema terminado */}
      <AnimatePresence mode="wait">
        {pending && viewing === null && (
          <motion.button
            key="cerrado"
            type="button"
            className="premio-cerrado"
            onClick={(e) => openPrize(e.currentTarget)}
            initial={{ opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', damping: 18, stiffness: 240 }}
          >
            <motion.svg
              viewBox="0 0 48 48"
              aria-hidden
              animate={{ rotate: [0, -8, 8, -5, 5, 0] }}
              transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.6 }}
            >
              <rect x="7" y="20" width="34" height="22" rx="3" className="premio-caja" />
              <rect x="4" y="13" width="40" height="9" rx="2.5" className="premio-tapa" />
              <rect x="21" y="13" width="6" height="29" className="premio-cinta" />
              <path d="M24 13c-4-7-12-7-11-2s8 3 11 2zM24 13c4-7 12-7 11-2s-8 3-11 2z" className="premio-cinta" />
            </motion.svg>
            <span>
              <strong>Tienes algo mío esperando</strong>
              <small>Toca para abrirlo</small>
            </span>
          </motion.button>
        )}
        {viewing !== null && (
          <motion.figure
            key={`premio-${viewing}`}
            className="premio"
            initial={{ opacity: 0, y: 24, scale: 0.86, rotate: -3 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: -1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', damping: 18, stiffness: 200 }}
          >
            {PREMIOS[viewing].foto && <img src={PREMIOS[viewing].foto} alt="" loading="lazy" />}
            <figcaption>{PREMIOS[viewing].texto}</figcaption>
            <button type="button" className="premio-cerrar" onClick={() => setViewing(null)}>
              Guardar
            </button>
          </motion.figure>
        )}
      </AnimatePresence>

      {opened > 0 && (
        <div className="premios-abiertos">
          <span>{isPreview ? `Revisión: los ${PREMIOS.length} premios (ella los va abriendo de uno en uno)` : 'Lo que has abierto'}</span>
          <div>
            {PREMIOS.slice(0, opened).map((p, i) => (
              <button
                key={i}
                type="button"
                className="premio-mini"
                data-active={viewing === i || undefined}
                onClick={() => setViewing(viewing === i ? null : i)}
                aria-label={`Ver el premio ${i + 1}`}
              >
                {p.foto ? <img src={p.foto} alt="" loading="lazy" /> : <span aria-hidden>✉</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {isPreview && (
        <button type="button" className="btn btn-ghost" onClick={() => setFlowers(flowers + 1)}>
          Revisión: simular un tema terminado
        </button>
      )}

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
