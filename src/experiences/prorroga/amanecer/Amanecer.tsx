import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { amanecer, temporada } from '../../../content/prorroga';
import { grandFinale } from '../../../lib/celebrate';
import { Markdown } from '../../../lib/markdown';
import { acorde, despertar, golpe, setMudo, silbatazo, useMudo } from '../../../lib/sonido';
import { Fuegos, type MandoFuegos } from '../Fuegos';
import { Bahia, Cielo, HORIZONTE, type Destello } from './Cielo';
import { Drones, DURA_FLORECER } from './Drones';
import { Luces, type ModoLuces } from './Luces';

type Acto = 'noche' | 'drones' | 'faroles' | 'carta' | 'sol' | 'fin';

/** Sitio de cada farolillo en pantalla, en %. */
const SITIOS = [[18, 31], [50, 28], [82, 33], [20, 54], [51, 50], [81, 57]];
const PALABRAS = temporada.cielo.length;

/** La carta, en trozos: el saludo va con el primer párrafo, y la despedida con la firma. */
function trozos(md: string) {
  const p = md.trim().split(/\n{2,}/);
  return [p.slice(0, 2).join('\n\n'), ...p.slice(2, -2), p.slice(-2).join('\n\n')];
}

/**
 * 1 de enero, a pantalla completa. De la medianoche al primer amanecer del año:
 * fuegos → el ramo de lirios hecho con drones → una luz por puerta, con fotos → la carta mientras clarea → sale el sol → el infinito.
 */
export function Amanecer({ onClose, onVisto }: { onClose: () => void; onVisto: () => void }) {
  const [acto, setActo] = useState<Acto>('noche');
  const [n, setN] = useState(0);
  const [foto, setFoto] = useState<number | null>(null);
  const [vistas, setVistas] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const quieto = !!useReducedMotion();
  const mudo = useMudo();
  const fuegos = useRef<MandoFuegos>(null);
  const caja = useRef<HTMLDivElement>(null);
  const destello = useRef<Destello>({ x: 0, y: 0, fuerza: 0, color: [1, 1, 1] });
  const [irse, setIrse] = useState(false);
  const cerrar = useRef<HTMLButtonElement>(null);
  const carta = useMemo(() => trozos(temporada.carta), []);

  // cuánta luz hay: la carta trae el amanecer, párrafo a párrafo
  const luz = useRef(0);
  luz.current = acto === 'noche' || acto === 'drones' ? 0 : acto === 'faroles' ? 0.08 : acto === 'carta' ? 0.16 + (0.54 * i) / Math.max(1, carta.length - 1) : 1;

  useEffect(() => {
    despertar();
    cerrar.current?.focus({ preventScroll: true });
    amanecer.faroles.forEach((f) => (new Image().src = f.foto));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (foto !== null) setFoto(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, foto]);

  const ir = (a: Acto) => {
    acorde({ noche: 0, drones: 2, faroles: 1, carta: 2, sol: 3, fin: 0 }[a]);
    setActo(a);
  };

  // tras la traca, el cielo se queda en calma y despegan los drones
  useEffect(() => {
    if (acto !== 'noche' || n < PALABRAS) return;
    const id = window.setTimeout(() => ir('drones'), 9200);
    return () => window.clearTimeout(id);
  }, [acto, n]);

  // el ramo florece con su acorde; al despedirlo, los drones suben y se cruzan con las primeras luces
  useEffect(() => {
    if (acto !== 'drones') return;
    const id = window.setTimeout(() => acorde(irse ? 1 : 3), irse ? 0 : quieto ? 0 : (DURA_FLORECER - 2.4) * 1000);
    const id2 = irse ? window.setTimeout(() => setActo('faroles'), quieto ? 0 : 1900) : 0;
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(id2);
    };
  }, [acto, irse, quieto]);

  const lanzar = (x: number, y: number) => {
    if (acto !== 'noche' || n >= PALABRAS) return;
    fuegos.current?.lanzar(x, y, temporada.cielo[n]);
    setN(n + 1);
  };
  const abrir = (k: number) => {
    acorde(k % 4);
    setFoto(k);
    setVistas((v) => (v.includes(k) ? v : [...v, k]));
  };
  const seguir = () => {
    if (i < carta.length - 1) {
      acorde((i + 1) % 4);
      setI(i + 1);
    } else {
      ir('sol');
      onVisto();
    }
  };
  const acabar = () => {
    silbatazo(0.5);
    setActo('fin');
    window.setTimeout(() => {
      golpe();
      acorde(0);
      grandFinale(2600);
    }, 1500);
  };

  const modo: ModoLuces = acto === 'noche' || (acto === 'drones' && !irse) ? 'nada' : acto === 'faroles' || acto === 'drones' ? 'suben' : acto === 'fin' ? 'infinito' : 'lejos';
  const entra = { initial: quieto ? { opacity: 0 } : { opacity: 0, y: 26 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: quieto ? 0 : -22, transition: { duration: 0.35 } }, transition: { duration: 0.9 } };

  return createPortal(
    <motion.div ref={caja} className="amanecer" role="dialog" aria-modal="true" aria-label={amanecer.titulo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
      <Cielo meta={luz} destello={destello} quieto={quieto} />
      <Luces modo={modo} quieto={quieto} />
      {acto === 'noche' && (
        <Fuegos ref={fuegos} className="amanecer-fuegos" agua={HORIZONTE} onDestello={(x, y, color, fuerza) => (destello.current = { x, y, color, fuerza: Math.min(1.6, fuerza + destello.current.fuerza * 0.4) })} />
      )}
      {acto === 'drones' && <Drones irse={irse} quieto={quieto} />}
      <Bahia />

      <AnimatePresence mode="wait">
        {acto === 'noche' && (
          <motion.button
            key="noche"
            type="button"
            className="amanecer-toque"
            aria-label={temporada.pista}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              const [W, H] = [window.innerWidth, window.innerHeight];
              const raton = e.detail > 0;
              lanzar(raton ? e.clientX : W / 2, raton ? Math.max(H * 0.2, Math.min(H * 0.5, e.clientY)) : H * 0.34);
            }}
          >
            {n < PALABRAS && (
              <motion.span key={n} className="amanecer-pista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: n ? 2.4 : 0.8, duration: 0.8 }}>
                {n === 0 && <b>{amanecer.fecha}</b>}
                {n === 0 ? temporada.pista : n < PALABRAS - 1 ? amanecer.otra : amanecer.ultima}
              </motion.span>
            )}
          </motion.button>
        )}

        {acto === 'drones' && (
          <motion.div key="drones" className="amanecer-acto amanecer-ramo" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            <motion.div className="amanecer-pie" initial={{ opacity: 0 }} animate={{ opacity: irse ? 0 : 1 }} transition={{ delay: irse || quieto ? 0 : DURA_FLORECER, duration: irse ? 0.3 : 0.9 }}>
              <h2>{amanecer.ramo}</h2>
              <p>{amanecer.gira}</p>
              <button type="button" className="btn btn-gold" disabled={irse} onClick={() => setIrse(true)}>
                {amanecer.seguir}
              </button>
            </motion.div>
          </motion.div>
        )}

        {acto === 'faroles' && (
          <motion.div key="faroles" className="amanecer-acto" exit={{ opacity: 0, transition: { duration: 0.4, delay: quieto ? 0 : 1.3 } }}>
            <motion.h2 className="amanecer-frase" {...entra} transition={{ duration: 1, delay: 0.6 }}>
              {amanecer.puertas}
            </motion.h2>
            {amanecer.faroles.map((f, k) => (
              <motion.button
                key={f.foto}
                type="button"
                className="farol"
                data-vista={vistas.includes(k) || undefined}
                style={{ left: `${SITIOS[k % SITIOS.length][0]}%`, top: `${SITIOS[k % SITIOS.length][1]}%` }}
                initial={quieto ? { opacity: 0 } : { opacity: 0, y: '70dvh', scale: 0.4 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={quieto ? { opacity: 0, transition: { duration: 0.3 } } : { opacity: 0, y: '-60dvh', scale: 0.3, transition: { duration: 1.3, delay: k * 0.07, ease: 'easeIn' } }}
                transition={{ duration: 3.2, delay: quieto ? 0 : 0.5 + k * 0.28, ease: [0.16, 0.8, 0.3, 1] }}
                onClick={() => abrir(k)}
                aria-label={`Farolillo ${k + 1}`}
              >
                <span style={{ animationDelay: `${-k * 0.9}s` }}>
                  <img src={f.foto} alt="" style={{ objectPosition: f.centro }} />
                </span>
              </motion.button>
            ))}
            <motion.div className="amanecer-pie" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: quieto ? 0 : 3.6, duration: 0.8 }}>
              {vistas.length ? (
                <button type="button" className="btn btn-gold" onClick={() => ir('carta')}>
                  {amanecer.soltar}
                </button>
              ) : (
                <p>{amanecer.toca}</p>
              )}
            </motion.div>
          </motion.div>
        )}

        {acto === 'carta' && (
          <motion.div key={`carta${i}`} className="amanecer-acto amanecer-carta" {...entra}>
            <div className="amanecer-texto" aria-live="polite">
              <Markdown md={carta[i]} />
            </div>
            <div className="amanecer-pie">
              <button type="button" className="btn btn-gold" onClick={seguir}>
                {i < carta.length - 1 ? amanecer.seguir : amanecer.sol}
              </button>
            </div>
          </motion.div>
        )}

        {acto === 'sol' && (
          <motion.div key="sol" className="amanecer-acto" exit={{ opacity: 0, transition: { duration: 0.4 } }}>
            <motion.div className="amanecer-ano" initial={quieto ? { opacity: 0 } : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.8, delay: 0.5 }}>
              <h2>2027</h2>
              <p>{amanecer.solTexto}</p>
            </motion.div>
            <ul className="amanecer-jornadas">
              {temporada.jornadas.map((j, k) => (
                <motion.li key={j.que} initial={quieto ? { opacity: 0 } : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: quieto ? 0 : 2.6 + k * 0.55 }}>
                  <small>{j.cuando}</small>
                  <strong>{j.que}</strong>
                </motion.li>
              ))}
            </ul>
            <motion.div className="amanecer-pie" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: quieto ? 0 : 5.2, duration: 0.8 }}>
              <button type="button" className="btn btn-gold" onClick={acabar}>
                {temporada.boton}
              </button>
            </motion.div>
          </motion.div>
        )}

        {acto === 'fin' && (
          <motion.div key="fin" className="amanecer-acto">
            <motion.div className="amanecer-cierre" {...entra} transition={{ duration: 1, delay: quieto ? 0 : 2 }}>
              <h2>{temporada.infinito}</h2>
              <p>{amanecer.cierre}</p>
            </motion.div>
            <motion.div className="amanecer-pie" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: quieto ? 0 : 4, duration: 0.8 }}>
              <button type="button" className="btn btn-gold" onClick={onClose}>
                {amanecer.volver}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {foto !== null && (
          <motion.button key="foto" type="button" className="amanecer-foto" onClick={() => setFoto(null)} aria-label="Cerrar la foto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.figure className="polaroid" initial={quieto ? false : { scale: 0.3, y: 60, rotate: -14 }} animate={{ scale: 1, y: 0, rotate: foto % 2 ? 2 : -2 }} exit={quieto ? undefined : { scale: 0.2, y: '-50dvh', transition: { duration: 0.5 } }} transition={{ type: 'spring', stiffness: 170, damping: 18 }}>
              <img src={amanecer.faroles[foto].foto} alt="" />
              <figcaption>{amanecer.faroles[foto].pie}</figcaption>
            </motion.figure>
          </motion.button>
        )}
      </AnimatePresence>

      <div className="pitido-mandos">
        <button type="button" className="icon-btn" onClick={() => setMudo(!mudo)} aria-label={mudo ? 'Activar el sonido' : 'Quitar el sonido'}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M4 10v4h4l5 4V6L8 10H4z" />
            {mudo ? <path d="M17 9.5l5 5M22 9.5l-5 5" /> : <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />}
          </svg>
        </button>
        <button ref={cerrar} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}
