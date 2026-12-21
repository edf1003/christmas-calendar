import { AnimatePresence, motion } from 'framer-motion';
import { paradas } from '../content/viaje';
import { burst, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';

// Puntos de la carretera, de Madrid (abajo) a Burgos (arriba), uno por parada.
const P: [number, number][] = [
  [90, 392], [228, 326], [96, 256], [232, 188], [100, 120], [200, 46],
];

const tramo = (i: number) => {
  const [x1, y1] = P[i - 1];
  const [x2, y2] = P[i];
  const m = (y1 + y2) / 2;
  return `M${x1} ${y1} C${x1} ${m} ${x2} ${m} ${x2} ${y2}`;
};

/** Día 22: el viaje a Burgos. Cada toque avanza hasta la siguiente parada y cuenta un recuerdo. */
export default function MapaViaje() {
  const [max, setMax] = useStored('mapa-viaje', 0);
  const [sel, setSel] = useStored('mapa-viaje-vista', 0);
  const last = paradas.length - 1;
  const actual = Math.min(sel, last);
  const parada = paradas[actual];
  const [cx, cy] = P[actual];

  const ir = (i: number, el?: Element) => {
    if (i > max) {
      setMax(i);
      if (i === last) burst(originOf(el));
    }
    setSel(i);
  };

  return (
    <div className="viaje">
      <svg className="viaje-mapa" viewBox="0 0 320 430" role="group" aria-label="Mapa de Madrid a Burgos">
        {P.slice(1).map((_, i) => (
          <g key={i} fill="none" strokeLinecap="round">
            <path d={tramo(i + 1)} stroke="rgba(245,234,216,0.12)" strokeWidth="14" />
            <path d={tramo(i + 1)} stroke="rgba(245,234,216,0.45)" strokeWidth="1.5" strokeDasharray="5 7" />
            {i < max && (
              <motion.path d={tramo(i + 1)} stroke="var(--gold)" strokeWidth="3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9 }} />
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
        {/* el coche */}
        <motion.g initial={false} animate={{ x: cx, y: cy - 16 }} transition={{ duration: 0.9, ease: 'easeInOut' }} pointerEvents="none">
          <path d="M-13 3 v-6 l5 -1 4 -6 h10 l5 6 4 1 v6z" fill="#f2c4ce" />
          <circle cx="-7" cy="4" r="3.4" fill="#1a0f1c" stroke="#f2c4ce" />
          <circle cx="8" cy="4" r="3.4" fill="#1a0f1c" stroke="#f2c4ce" />
        </motion.g>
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
