import { AnimatePresence, motion } from 'framer-motion';
import { estrellas, finalConstelacion } from '../content/viaje';
import { hearts, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';

// Posiciones de las ocho estrellas: unidas en orden dibujan un corazón.
const P: [number, number][] = [
  [160, 100], [222, 52], [286, 98], [262, 180], [160, 278], [58, 180], [34, 98], [98, 52],
];

// Estrellitas de fondo, siempre en el mismo sitio.
const azar = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
const fondo = Array.from({ length: 70 }, (_, i) => [azar(i * 2 + 1) * 320, azar(i * 2 + 2) * 320, i % 7 === 0 ? 1.3 : 0.7]);

/** Día 23: se tocan las estrellas en orden; cada una guarda un momento y al final aparece un corazón. */
export default function Constelacion() {
  const [n, setN] = useStored('constelacion', 0);
  const [sel, setSel] = useStored('constelacion-vista', 0);
  const total = estrellas.length;
  const hecha = n >= total;
  const actual = n > 0 ? estrellas[Math.min(sel, n - 1, total - 1)] : null;

  const tocar = (i: number, el: Element) => {
    if (i > n) return;
    if (i === n) {
      setN(i + 1);
      if (i === total - 1) hearts(originOf(el.closest('svg')));
    }
    setSel(i);
  };

  return (
    <div className="constelacion">
      <svg className="constelacion-cielo" viewBox="0 0 320 320" role="group" aria-label="Cielo con ocho estrellas">
        {fondo.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#fff6e0" opacity={0.2 + (i % 4) * 0.1} />
        ))}
        {hecha && (
          <motion.path
            d={`M${P.map((p) => p.join(' ')).join(' L')}z`}
            fill="var(--rose)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.14 }}
            transition={{ duration: 1.6 }}
          />
        )}
        {P.map(([x, y], i) => {
          // la línea i une la estrella i con la siguiente; la última cierra el dibujo
          if (!(i + 1 < n || (hecha && i === total - 1))) return null;
          const [x2, y2] = P[(i + 1) % total];
          return (
            <motion.path key={i} d={`M${x} ${y} L${x2} ${y2}`} stroke="var(--gold)" strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
          );
        })}
        {P.map(([x, y], i) => {
          const encendida = i < n;
          const siguiente = i === n;
          return (
            <g
              key={i}
              className="estrella"
              data-siguiente={siguiente || undefined}
              role="button"
              tabIndex={i <= n ? 0 : -1}
              aria-label={encendida ? estrellas[i].titulo : `Estrella ${i + 1}`}
              aria-disabled={i > n}
              onClick={(e) => tocar(i, e.currentTarget)}
              onKeyDown={(e) => e.key === 'Enter' && tocar(i, e.currentTarget)}
            >
              <circle cx={x} cy={y} r="24" fill="transparent" />
              <path
                className="estrella-forma"
                d={`M${x} ${y - 11} Q${x + 1.5} ${y - 1.5} ${x + 11} ${y} Q${x + 1.5} ${y + 1.5} ${x} ${y + 11} Q${x - 1.5} ${y + 1.5} ${x - 11} ${y} Q${x - 1.5} ${y - 1.5} ${x} ${y - 11}z`}
                fill={encendida ? 'var(--gold)' : siguiente ? '#fff6e0' : 'rgba(245,234,216,0.35)'}
              />
            </g>
          );
        })}
      </svg>

      <p className="constelacion-cuenta">{hecha ? finalConstelacion : n === 0 ? 'Toca la estrella que parpadea.' : `${n} de ${total}`}</p>

      <AnimatePresence mode="wait" initial={false}>
        {actual && (
          <motion.div key={actual.titulo} className="momento" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <h3 className="momento-titulo">{actual.titulo}</h3>
            {actual.foto && <img className="momento-foto" src={actual.foto} alt="" />}
            <p>{actual.texto}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
