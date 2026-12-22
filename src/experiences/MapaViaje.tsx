import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { paradas } from '../content/viaje';
import { burst, hearts } from '../lib/celebrate';
import { useStored } from '../lib/storage';
import { Escena, type Paseo } from './camino/Escena';
import { TRAMO } from './camino/terreno';
import { Catedral, Pino } from './paisaje';

const PASEO_MS = 8500;
const last = paradas.length - 1;

/** Montón de fotos de una parada: se toca para pasar a la siguiente. */
function Fotos({ fotos, lugar }: { fotos: string[]; lugar: string }) {
  const [i, setI] = useState(0);
  const varias = fotos.length > 1;
  return (
    <button
      type="button"
      className="camino-foto"
      data-monton={varias || undefined}
      disabled={!varias}
      onClick={() => setI((v) => (v + 1) % fotos.length)}
      aria-label={varias ? `Foto ${i + 1} de ${fotos.length}, ${lugar}. Toca para ver otra` : `Foto, ${lugar}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.img
          key={fotos[i]}
          src={fotos[i]}
          alt=""
          initial={{ opacity: 0, x: 60, rotate: 9 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -70, rotate: -10 }}
          transition={{ duration: 0.35 }}
        />
      </AnimatePresence>
      {varias && (
        <span className="camino-foto-n">
          {i + 1}/{fotos.length}
        </span>
      )}
    </button>
  );
}

/** El paseo a pantalla completa. */
function Camino({ onClose }: { onClose: () => void }) {
  const [max, setMax] = useStored('camino-burgos', 0);
  // si ya llegó a Burgos, al volver a entrar se empieza de nuevo
  const [actual, setActual] = useState(max >= last ? 0 : max);
  const [hacia, setHacia] = useState<number | null>(null);
  const paseo = useRef<Paseo>({ de: actual * TRAMO, a: actual * TRAMO, t0: 0, ms: 0 });
  const cerrar = useRef<HTMLButtonElement>(null);
  const quieto = useReducedMotion();

  useEffect(() => {
    cerrar.current?.focus({ preventScroll: true });
    // Escape cierra solo el paseo, no la puerta que hay debajo
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  // precarga las fotos para que no aparezcan a medias al llegar
  useEffect(() => {
    paradas.forEach((p) => p.fotos?.forEach((f) => (new Image().src = f)));
  }, []);

  useEffect(() => {
    if (hacia == null) return;
    const t = window.setTimeout(() => {
      setActual(hacia);
      setHacia(null);
      setMax((m) => Math.max(m, hacia));
      if (hacia === last) {
        burst({ x: 0.5, y: 0.35 });
        hearts({ x: 0.5, y: 0.35 });
      }
    }, paseo.current.ms);
    return () => window.clearTimeout(t);
  }, [hacia, setMax]);

  const andar = () => {
    paseo.current = { de: actual * TRAMO, a: (actual + 1) * TRAMO, t0: performance.now(), ms: quieto ? 0 : PASEO_MS };
    setHacia(actual + 1);
  };
  const saltar = (i: number) => {
    if (hacia != null || i > max) return;
    paseo.current = { de: i * TRAMO, a: i * TRAMO, t0: 0, ms: 0 };
    setActual(i);
  };

  const parada = paradas[actual];

  return (
    <div className="camino" role="dialog" aria-modal="true" aria-label="Camino a Burgos">
      <div className="camino-escena" aria-hidden>
        <Escena paseo={paseo} />
      </div>

      <header className="camino-barra">
        <ol className="camino-ruta">
          {paradas.map((p, i) => (
            <li key={p.lugar} data-hecha={i <= actual || undefined}>
              {i > 0 && (
                <span className="camino-tramo">
                  <motion.i
                    initial={false}
                    animate={{ scaleX: i <= actual || i === hacia ? 1 : 0 }}
                    transition={{ duration: i === hacia && !quieto ? PASEO_MS / 1000 : 0.2, ease: 'linear' }}
                  />
                </span>
              )}
              <button type="button" disabled={i > max || hacia != null} aria-label={p.lugar} aria-current={i === actual ? 'step' : undefined} onClick={() => saltar(i)} />
            </li>
          ))}
        </ol>
        <button ref={cerrar} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="camino-panel" aria-live="polite">
        <AnimatePresence mode="wait">
          {hacia == null ? (
            <motion.div key={`p${actual}`} className="camino-parada" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.4 }}>
              {!!parada.fotos?.length && <Fotos fotos={parada.fotos} lugar={parada.lugar} />}
              <div className="camino-texto">
                <p className="kicker">{parada.lugar}</p>
                <h3 className="momento-titulo">{parada.titulo}</h3>
                <p>{parada.texto}</p>
              </div>
              {actual < last ? (
                <button type="button" className="btn btn-gold" onClick={andar}>
                  Andar hasta {paradas[actual + 1].lugar}
                </button>
              ) : (
                <button type="button" className="btn btn-gold" onClick={() => saltar(0)}>
                  Volver a la salida
                </button>
              )}
            </motion.div>
          ) : (
            <motion.p key={`c${hacia}`} className="camino-frase" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
              {paradas[hacia].camino ?? `Camino de ${paradas[hacia].lugar}`}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Día 22: andando de Madrid a Burgos. */
export default function MapaViaje() {
  const [abierto, setAbierto] = useState(false);
  const [max] = useStored('camino-burgos', 0);
  const cerrar = useCallback(() => setAbierto(false), []);

  return (
    <div className="ruta-portada">
      <svg viewBox="-60 -74 120 80" aria-hidden>
        <defs>
          <radialGradient id="vj-halo">
            <stop offset="0" stopColor="#ffd27a" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <Catedral x={0} y={0} />
        <Pino x={-40} y={2} />
        <Pino x={42} y={2} s={0.7} />
      </svg>
      <p className="kicker">Madrid → Burgos</p>
      <button type="button" className="btn btn-gold" onClick={() => setAbierto(true)}>
        {max === 0 ? 'Empezar el viaje' : max >= last ? 'Repetir el viaje' : 'Seguir el viaje'}
      </button>
      {abierto && createPortal(<Camino onClose={cerrar} />, document.body)}
    </div>
  );
}
