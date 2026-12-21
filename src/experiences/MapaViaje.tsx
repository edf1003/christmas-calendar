import { AnimatePresence, animate, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { paradas } from '../content/viaje';
import { burst, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';
import { Estrellitas, Nieve } from './cielo';
import { Barrio, Catedral, Palacio, Pino, Sierra, Torres, Vinas } from './paisaje';

// Puntos de la carretera, de Madrid (abajo) a Burgos (arriba), uno por parada.
const P: [number, number][] = [
  [90, 448], [228, 372], [96, 292], [232, 212], [100, 138], [214, 68],
];

const curva = (i: number) => {
  const [x1, y1] = P[i - 1];
  const [x2, y2] = P[i];
  const m = (y1 + y2) / 2;
  return `C${x1} ${m} ${x2} ${m} ${x2} ${y2}`;
};
const tramo = (i: number) => `M${P[i - 1].join(' ')} ${curva(i)}`;
const carretera = `M${P[0].join(' ')} ${P.slice(1).map((_, i) => curva(i + 1)).join(' ')}`;

/** El coche recorre la carretera (hacia delante o hacia atrás) hasta la parada elegida. */
function Coche({ destino }: { destino: number }) {
  const via = useRef<SVGPathElement>(null);
  const coche = useRef<SVGGElement>(null);
  const pos = useRef<number | null>(null);
  const quieto = useReducedMotion();

  useEffect(() => {
    const path = via.current!;
    const medir = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const fin = P.slice(1, destino + 1).reduce((total, _, i) => {
      medir.setAttribute('d', tramo(i + 1));
      return total + medir.getTotalLength();
    }, 0);
    let anterior = pos.current ?? fin;
    const pintar = (l: number) => {
      const { x, y } = path.getPointAtLength(l);
      const dx = path.getPointAtLength(l + 2).x - path.getPointAtLength(Math.max(0, l - 2)).x;
      // mira hacia donde avanza
      const giro = (l >= anterior ? dx : -dx) < -0.5 ? -1 : 1;
      coche.current!.setAttribute('transform', `translate(${x} ${y - 13}) scale(${giro} 1)`);
      pos.current = anterior = l;
    };
    if (pos.current == null || quieto) {
      pintar(fin);
      return;
    }
    const a = animate(pos.current, fin, { duration: 1.4, ease: 'easeInOut', onUpdate: pintar });
    return () => a.stop();
  }, [destino, quieto]);

  return (
    <g pointerEvents="none">
      <path ref={via} d={carretera} fill="none" />
      <g ref={coche}>
        <path d="M13 1 L44-7 V13Z" fill="url(#vj-faro)" />
        {/* el árbol atado en el techo */}
        <path d="M-12-13 L8-18 L6-10Z" fill="#3f7a5e" />
        <path d="M-15 5 V-2 Q-15-4-12-4 L-9-4 L-5-11 H6 L11-4 Q15-3 15 0 V5Z" fill="#e8798f" />
        <path d="M-6-5 L-3.5-9.5 H0 V-5ZM2-5 V-9.5 H5 L8.5-5Z" fill="#ffeccc" />
        <circle cx="14" cy="0" r="1.8" fill="#fff3c4" />
        {[-8, 8].map((x) => (
          <g key={x}>
            <circle cx={x} cy="5" r="4" fill="#1a0f1c" />
            <circle cx={x} cy="5" r="1.6" fill="#bfaeb6" />
          </g>
        ))}
      </g>
    </g>
  );
}

/** El mapa: cada toque avanza hasta la siguiente parada y cuenta un recuerdo. */
function Mapa() {
  const [max, setMax] = useStored('mapa-viaje', 0);
  const [sel, setSel] = useStored('mapa-viaje-vista', 0);
  const last = paradas.length - 1;
  const actual = Math.min(sel, last);
  const parada = paradas[actual];

  const ir = (i: number, el?: Element) => {
    if (i > max) {
      setMax(i);
      if (i === last) burst(originOf(el));
    }
    setSel(i);
  };

  return (
    <div className="viaje">
      <svg className="viaje-mapa" viewBox="0 0 320 480" role="group" aria-label="Mapa de Madrid a Burgos">
        <defs>
          <linearGradient id="vj-cielo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141034" />
            <stop offset="0.55" stopColor="#2b1c46" />
            <stop offset="1" stopColor="#5a2c4e" />
          </linearGradient>
          <radialGradient id="vj-halo">
            <stop offset="0" stopColor="#ffd27a" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="vj-faro">
            <stop offset="0" stopColor="#fff3c4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="320" height="480" fill="url(#vj-cielo)" />
        <Estrellitas n={60} w={320} h={300} />
        {/* la luna */}
        <circle cx="286" cy="34" r="30" fill="url(#vj-halo)" />
        <path d="M290 20 a15 15 0 1 0 12 24 a12 12 0 0 1 -12 -24z" fill="#fbe6bf" />
        {/* lomas nevadas */}
        <g fill="#e6ecfa">
          <path d="M0 120 Q80 92 170 116 T320 104 V480 H0Z" opacity="0.05" />
          <path d="M0 260 Q90 224 190 252 T320 240 V480 H0Z" opacity="0.06" />
          <path d="M0 400 Q100 366 200 394 T320 384 V480 H0Z" opacity="0.08" />
        </g>
        <Catedral x={66} y={84} />
        <Palacio x={256} y={146} />
        <Vinas x={52} y={214} />
        <Sierra x={258} y={294} />
        <Barrio x={54} y={382} />
        <Torres x={264} y={458} />
        {[[160, 98, 0.6], [146, 104, 0.45], [20, 270, 0.7], [160, 338, 0.6], [298, 390, 0.8], [30, 462, 0.9], [176, 460, 0.6]].map(([x, y, k]) => (
          <Pino key={`${x}-${y}`} x={x} y={y} s={k} />
        ))}
        {P.slice(1).map((_, i) => (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={tramo(i + 1)} stroke="#0f0a18" strokeWidth="17" />
            <path d={tramo(i + 1)} stroke="rgba(245,234,216,0.45)" strokeWidth="1.5" strokeDasharray="5 7" />
            {i < max && (
              <motion.path d={tramo(i + 1)} stroke="var(--gold)" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
            )}
          </g>
        ))}
        {paradas.map((p, i) => {
          const [x, y] = P[i];
          const abierta = i <= max;
          const siguiente = i === max + 1;
          const derecha = x < 160;
          return (
            <g
              key={p.lugar}
              className="viaje-punto"
              data-siguiente={siguiente || undefined}
              role="button"
              tabIndex={abierta || siguiente ? 0 : -1}
              aria-label={p.lugar}
              aria-disabled={!(abierta || siguiente)}
              onClick={(e) => (abierta || siguiente) && ir(i, e.currentTarget)}
              onKeyDown={(e) => e.key === 'Enter' && (abierta || siguiente) && ir(i, e.currentTarget)}
            >
              <circle cx={x} cy={y} r="24" fill="transparent" />
              <circle cx={x} cy={y} r="9" fill={abierta ? 'var(--gold)' : 'var(--surface-2)'} stroke="var(--gold)" strokeWidth="2" />
              <text x={x + (derecha ? 18 : -18)} y={y + 5} textAnchor={derecha ? 'start' : 'end'} className="viaje-lugar">
                {p.lugar}
              </text>
            </g>
          );
        })}
        <Coche destino={actual} />
        <Nieve n={45} w={320} h={480} />
      </svg>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={actual} className="momento" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          <p className="kicker">{parada.lugar}</p>
          <h3 className="momento-titulo">{parada.titulo}</h3>
          {parada.foto && <img className="momento-foto" src={parada.foto} alt="" />}
          <p>{parada.texto}</p>
        </motion.div>
      </AnimatePresence>

      {actual < last ? (
        <button type="button" className="btn btn-gold" onClick={(e) => ir(actual + 1, e.currentTarget)}>
          Seguir hacia {paradas[actual + 1].lugar}
        </button>
      ) : (
        <button type="button" className="btn btn-gold" onClick={() => setSel(0)}>
          Volver a la salida
        </button>
      )}
    </div>
  );
}

/** El viaje a pantalla completa. */
function Pantalla({ onClose }: { onClose: () => void }) {
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cerrar.current?.focus({ preventScroll: true });
    // Escape cierra solo el mapa, no la puerta que hay debajo
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div className="ruta" role="dialog" aria-modal="true" aria-label="Camino a Burgos">
      <header className="ruta-barra">
        <h3>Camino a Burgos</h3>
        <button ref={cerrar} type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>
      <Mapa />
    </div>
  );
}

/** Día 22: el viaje a Burgos. */
export default function MapaViaje() {
  const [abierto, setAbierto] = useState(false);
  const [max] = useStored('mapa-viaje', 0);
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
        {max === 0 ? 'Empezar el viaje' : 'Seguir el viaje'}
      </button>
      {abierto && createPortal(<Pantalla onClose={cerrar} />, document.body)}
    </div>
  );
}
