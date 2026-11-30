import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { config } from '../content/config';
import { abreloCuando } from '../content/experiencias';
import { hearts, originOf } from '../lib/celebrate';
import { plain } from '../lib/markdown';
import { useStoredSet } from '../lib/storage';

/** Un color de papel por sobre (papel, sombra de los pliegues, forro). */
const PALETAS = [
  { env: '#f1e4c9', dark: '#d9c29b', liner: '#c94a5c' },
  { env: '#f3d9d8', dark: '#dcb3b2', liner: '#7a2843' },
  { env: '#dfe6d3', dark: '#bccaa9', liner: '#b98f3e' },
  { env: '#e4dcef', dark: '#c3b6d8', liner: '#54306e' },
];

/** Cuánto tarda el sobre en abrirse (lacre, solapa, carta fuera) antes de leer la carta. */
const OPEN_MS = 1350;
/** Al guardar: lo que tarda la carta en volver a entrar antes de cerrar la solapa. */
const CLOSE_MS = 380;

function Sobre({ i, open, read }: { i: number; open: boolean; read: boolean }) {
  const s = abreloCuando[i];
  const pal = PALETAS[i % PALETAS.length];
  const style = { '--env': pal.env, '--env-dark': pal.dark, '--liner': pal.liner } as CSSProperties;
  return (
    <div className="env" data-open={open || undefined} data-read={read || undefined} style={style}>
      <div className="env-back">
        <span className="env-liner" />
      </div>
      <div className="env-letter">
        <span className="env-letter-title">Ábrelo cuando {s.cuando}</span>
        <span className="env-letter-lines" />
      </div>
      <div className="env-pocket" />
      <div className="env-flap">
        <span className="env-flap-in" />
      </div>
      <div className="env-seal" aria-hidden>
        <svg viewBox="0 0 24 24">
          <path d="M12 20s-6.5-4-8.3-8C2.4 9 4.2 5.8 7.3 5.8c1.9 0 3.1 1 3.8 2.1.8-1.1 2-2.1 3.9-2.1 3.1 0 4.9 3.2 3.6 6.2C16.8 16 12 20 12 20z" />
        </svg>
      </div>
      <div className="env-label">
        <small>Ábrelo cuando</small>
        <span>{s.cuando}</span>
      </div>
      <span className="env-stamp" aria-hidden>
        <b>{i + 1}</b>
        dic
      </span>
      {read && <span className="env-leida">Leída</span>}
    </div>
  );
}

/**
 * Día 13: carrusel de sobres. Se desliza (o con las flechas) entre ellos; al tocar el del
 * centro salta el lacre, se abre la solapa y sale la carta, que se despliega para leerla.
 * "Guardar en su sobre" la vuelve a meter. Los leídos se quedan marcados.
 */
export default function AbreloCuando() {
  const read = useStoredSet<number>('sobres-abiertos');
  const n = abreloCuando.length;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [reading, setReading] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);

  const go = (d: number) => {
    if (open !== null) return;
    setIndex((i) => Math.min(n - 1, Math.max(0, i + d)));
  };

  const openEnvelope = (i: number, el: HTMLElement) => {
    if (open !== null) return;
    if (i !== index) {
      setIndex(i);
      return;
    }
    setOpen(i);
    if (!read.has(i)) window.setTimeout(() => hearts(originOf(el)), 260);
    window.setTimeout(() => {
      setReading(i);
      read.add(i);
    }, OPEN_MS);
  };

  const store = () => {
    setReading(null);
    setClosing(true);
  };

  // tras plegar la carta, vuelve a entrar en el sobre y la solapa se cierra
  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(() => {
      setOpen(null);
      setClosing(false);
    }, CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing]);

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -40 || info.velocity.x < -400) go(1);
    else if (info.offset.x > 40 || info.velocity.x > 400) go(-1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };

  return (
    <div className="sobrecar">
      <AnimatePresence mode="wait" initial={false}>
        {reading === null ? (
          <motion.div
            key="carrusel"
            className="sobrecar-carrusel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <motion.div
              className="sobrecar-escena"
              onPanEnd={onPanEnd}
              onKeyDown={onKeyDown}
              tabIndex={0}
              role="group"
              aria-roledescription="carrusel"
              aria-label={`Sobre ${index + 1} de ${n}`}
            >
              {abreloCuando.map((s, i) => {
                const off = i - index;
                const abs = Math.abs(off);
                return (
                  <motion.button
                    key={i}
                    type="button"
                    className="sobrecar-item"
                    aria-label={`Ábrelo cuando ${s.cuando}${read.has(i) ? ' (leída)' : ''}`}
                    aria-hidden={abs > 1 || undefined}
                    tabIndex={off === 0 ? 0 : -1}
                    onClick={(e) => openEnvelope(i, e.currentTarget)}
                    initial={false}
                    animate={{
                      x: `${off * 64}%`,
                      scale: off === 0 ? 1 : 0.78,
                      rotateY: off * -24,
                      rotateZ: off === 0 ? 0 : off * 2,
                      opacity: abs > 1 ? 0 : off === 0 ? 1 : 0.55,
                      filter: off === 0 ? 'brightness(1)' : 'brightness(0.7)',
                    }}
                    style={{ zIndex: 10 - abs }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    whileTap={off === 0 && open === null ? { scale: 0.97 } : undefined}
                  >
                    <motion.div
                      animate={off === 0 && open === null ? { y: [0, -5, 0] } : { y: 0 }}
                      transition={off === 0 && open === null ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.3 }}
                    >
                      <Sobre i={i} open={open === i} read={read.has(i)} />
                    </motion.div>
                  </motion.button>
                );
              })}
            </motion.div>

            <div className="sobrecar-nav">
              <button type="button" className="sobrecar-flecha" onClick={() => go(-1)} disabled={index === 0} aria-label="Sobre anterior">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <div className="sobrecar-puntos">
                {abreloCuando.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    className="sobrecar-punto"
                    data-active={i === index || undefined}
                    data-read={read.has(i) || undefined}
                    onClick={() => open === null && setIndex(i)}
                    aria-label={`Ir al sobre ${i + 1}`}
                  />
                ))}
              </div>
              <button type="button" className="sobrecar-flecha" onClick={() => go(1)} disabled={index === n - 1} aria-label="Sobre siguiente">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <p className="sobrecar-pista">{open === null ? 'Desliza para ver los sobres · toca el del centro para abrirlo' : ' '}</p>
          </motion.div>
        ) : (
          <motion.article
            key={`carta-${reading}`}
            className="carta-papel"
            style={{ transformOrigin: '50% 0%' }}
            initial={{ opacity: 0, scaleY: 0.25, y: -30, rotate: -1.5 }}
            animate={{ opacity: 1, scaleY: 1, y: 0, rotate: -0.6 }}
            exit={{ opacity: 0, scaleY: 0.25, y: -20, transition: { duration: 0.3, ease: [0.5, 0, 0.75, 0] } }}
            transition={{ type: 'spring', damping: 20, stiffness: 190 }}
          >
            <p className="carta-papel-titulo">Ábrelo cuando {abreloCuando[reading].cuando}</p>
            <p className="carta-papel-texto">{abreloCuando[reading].texto}</p>
            <p className="carta-papel-firma">{plain(config.senderName)}</p>
            <button type="button" className="carta-papel-guardar" onClick={store}>
              Guardar en su sobre
            </button>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
