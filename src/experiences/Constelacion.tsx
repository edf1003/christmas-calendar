import { AnimatePresence, motion } from 'framer-motion';
import { estrellas, finalConstelacion } from '../content/viaje';
import { hearts, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';
import { Estrellitas, Nieve } from './cielo';

// Posiciones de las ocho estrellas: unidas en orden dibujan un corazón.
const P: [number, number][] = [
  [160, 100], [222, 52], [286, 98], [262, 180], [160, 278], [58, 180], [34, 98], [98, 52],
];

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
      <svg className="constelacion-cielo" viewBox="0 0 320 400" role="group" aria-label="Cielo con ocho estrellas">
        <defs>
          <linearGradient id="co-cielo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0b0a24" />
            <stop offset="0.65" stopColor="#1f1745" />
            <stop offset="1" stopColor="#5b2e5c" />
          </linearGradient>
          <radialGradient id="co-nube">
            <stop offset="0" stopColor="#8d6bd8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#8d6bd8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="co-halo">
            <stop offset="0" stopColor="#ffe6ae" stopOpacity="0.8" />
            <stop offset="1" stopColor="#ffe6ae" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="400" fill="url(#co-cielo)" />
        <ellipse cx="90" cy="120" rx="150" ry="70" fill="url(#co-nube)" transform="rotate(-28 90 120)" />
        <ellipse cx="250" cy="240" rx="130" ry="60" fill="url(#co-nube)" transform="rotate(-28 250 240)" />
        <Estrellitas n={150} w={320} h={340} />
        <path className="fugaz" d="M40 30 l46 18" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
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
            <g key={i} strokeLinecap="round">
              {[[7, 0.18], [1.6, 1]].map(([w, o]) => (
                <motion.path key={w} d={`M${x} ${y} L${x2} ${y2}`} stroke="#ffe0a0" strokeWidth={w} opacity={o} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
              ))}
            </g>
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
              {(encendida || siguiente) && <circle className="halo" cx={x} cy={y} r={encendida ? 20 : 16} fill="url(#co-halo)" />}
              <path
                className="estrella-forma"
                d={`M${x} ${y - 11} Q${x + 1.5} ${y - 1.5} ${x + 11} ${y} Q${x + 1.5} ${y + 1.5} ${x} ${y + 11} Q${x - 1.5} ${y + 1.5} ${x - 11} ${y} Q${x - 1.5} ${y - 1.5} ${x} ${y - 11}z`}
                fill={encendida ? 'var(--gold)' : siguiente ? '#fff6e0' : 'rgba(245,234,216,0.35)'}
              />
            </g>
          );
        })}
        {/* los dos, mirando al cielo desde la loma */}
        <g pointerEvents="none">
          <path d="M0 372 Q70 340 160 352 T320 362 V400 H0Z" fill="#150d24" />
          <g fill="#0a0612">
            <circle cx="150" cy="330" r="6" />
            <path d="M141 353 Q141 336 150 336 T159 353Z" />
            <circle cx="166" cy="333" r="5.5" />
            <path d="M157 353 Q158 339 166 339 T176 353Z" />
          </g>
          {[[22, 368], [40, 362], [284, 366], [304, 372]].map(([x, y]) => (
            <path key={x} d={`M${x} ${y - 30} l10 30 h-20z`} fill="#0f0a1c" />
          ))}
        </g>
        <Nieve n={20} w={320} h={400} />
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
