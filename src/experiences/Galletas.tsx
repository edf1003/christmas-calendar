import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { galletas } from '../content/galletas';
import { hearts, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';

const glaseado = '#fffaf0';
const rojo = '#d8435a';
const verde = '#3f8a64';

// Cada adorno tiene tres opciones; la galleta guarda el índice elegido (-1 = sin poner).
const adornos = [
  { nombre: 'Ojos', opciones: ['Puntitos', 'Felices', 'Guiño'] },
  { nombre: 'Boca', opciones: ['Sonrisa', 'Risa', 'Besito'] },
  { nombre: 'Gorro', opciones: ['Papá Noel', 'De lana', 'Lazo'] },
  { nombre: 'Bufanda', opciones: ['Roja', 'Verde', 'Rayas'] },
  { nombre: 'Botones', opciones: ['Gominolas', 'Corazones', 'Glaseado'] },
];

type Galleta = number[];
const vacia = (): Galleta => adornos.map(() => -1);

const corazon = (x: number, y: number) =>
  `M${x} ${y + 6} C${x - 11} ${y - 1} ${x - 5} ${y - 10} ${x} ${y - 3} C${x + 5} ${y - 10} ${x + 11} ${y - 1} ${x} ${y + 6}z`;

const cuerpo =
  'M100 22 C128 22 146 42 146 66 C146 82 138 94 128 101 C142 108 162 106 176 112 C194 120 188 148 168 146 C156 145 144 142 136 142 C134 160 138 172 148 190 C160 212 162 232 142 240 C122 248 110 228 100 206 C90 228 78 248 58 240 C38 232 40 212 52 190 C62 172 66 160 64 142 C56 142 44 145 32 146 C12 148 6 120 24 112 C38 106 58 108 72 101 C62 94 54 82 54 66 C54 42 72 22 100 22Z';

function Dibujo({ g, horneada }: { g: Galleta; horneada?: boolean }) {
  const [ojos, boca, gorro, bufanda, botones] = g;
  const trazo = { fill: 'none', stroke: glaseado, strokeWidth: 4, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 200 260" aria-hidden>
      <ellipse cx="100" cy="248" rx="70" ry="7" fill="#000" opacity="0.25" />
      <path d={cuerpo} fill={horneada ? '#b56a32' : '#dca66c'} stroke={horneada ? '#8c4b1f' : '#c38b52'} strokeWidth="5" />
      {/* ribetes de glaseado en manos y pies */}
      <path d="M26 118 q10 12 0 24 M174 118 q-10 12 0 24 M50 214 q18 2 30 20 M150 214 q-18 2 -30 20" {...trazo} />

      {ojos === 0 && <g fill="#3a1d10"><circle cx="82" cy="62" r="6" /><circle cx="118" cy="62" r="6" /></g>}
      {ojos === 1 && <path d="M74 65 q8 -12 16 0 M110 65 q8 -12 16 0" {...trazo} />}
      {ojos === 2 && <g><circle cx="82" cy="62" r="6" fill="#3a1d10" /><path d="M110 63 q8 -9 16 0" {...trazo} /></g>}
      {ojos >= 0 && <g fill={rojo} opacity="0.45"><circle cx="70" cy="78" r="7" /><circle cx="130" cy="78" r="7" /></g>}

      {boca === 0 && <path d="M84 80 q16 15 32 0" {...trazo} />}
      {boca === 1 && <path d="M82 78 h36 q-4 20 -18 20 t-18 -20z" fill={rojo} stroke={glaseado} strokeWidth="3" />}
      {boca === 2 && <path d={corazon(100, 86)} fill={rojo} />}

      {bufanda >= 0 && (
        <g>
          <path d="M66 97 Q100 114 134 97 L136 112 Q100 130 64 112Z M112 116 l20 -4 9 38 -20 5z" fill={bufanda === 1 ? verde : rojo} />
          {bufanda === 2 && <path d="M76 103 l-3 15 M92 108 v15 M108 108 l1 15 M124 103 l3 15 M118 128 l20 -5 M122 142 l18 -5" {...trazo} />}
        </g>
      )}

      {botones === 0 && [rojo, verde, '#e7a93a'].map((c, i) => <circle key={c} cx="100" cy={138 + i * 24} r="8" fill={c} stroke={glaseado} strokeWidth="2" />)}
      {botones === 1 && [138, 162, 186].map((y) => <path key={y} d={corazon(100, y)} fill={rojo} stroke={glaseado} strokeWidth="2" />)}
      {botones === 2 && <path d="M88 134 l24 14 -24 14 24 14 -24 14" {...trazo} />}

      {gorro === 0 && (
        <g>
          <path d="M62 40 Q80 -6 118 6 Q146 14 152 48 Q134 30 138 42Z" fill={rojo} />
          <rect x="58" y="32" width="84" height="14" rx="7" fill={glaseado} />
          <circle cx="152" cy="50" r="9" fill={glaseado} />
        </g>
      )}
      {gorro === 1 && (
        <g>
          <path d="M64 40 Q66 6 100 6 T136 40Z" fill={verde} />
          <rect x="60" y="34" width="80" height="13" rx="4" fill="#2f6b4d" />
          <circle cx="100" cy="8" r="10" fill={glaseado} />
        </g>
      )}
      {gorro === 2 && (
        <g fill={rojo} stroke={glaseado} strokeWidth="2">
          <path d="M126 32 L104 18 V46Z M126 32 L148 18 V46Z" />
          <circle cx="126" cy="32" r="7" />
        </g>
      )}
    </svg>
  );
}

/** Día 23: decorar una galleta para cada uno y meterlas al horno. */
export default function Galletas() {
  const [hechas, setHechas] = useStored<Galleta[]>('galletas', [vacia(), vacia()]);
  const [lista, setLista] = useStored('galletas-horneadas', false);
  const [quien, setQuien] = useState(0);
  const [cual, setCual] = useState(0);
  const [horno, setHorno] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  const completa = (g: Galleta) => g.every((v) => v >= 0);

  useEffect(() => {
    if (!horno) return;
    const t = window.setTimeout(() => {
      setHorno(false);
      setLista(true);
      hearts(originOf(boton.current));
    }, 3200);
    return () => window.clearTimeout(t);
  }, [horno, setLista]);

  const poner = (opcion: number) => {
    setHechas((h) => h.map((g, i) => (i === quien ? g.map((v, j) => (j === cual ? opcion : v)) : g)));
  };

  if (horno || lista) {
    return (
      <div className="galletas">
        <div className="galletas-horno" data-encendido={horno || undefined}>
          {hechas.map((g, i) => (
            <motion.figure key={i} initial={{ scale: 0.92 }} animate={{ scale: horno ? [0.92, 1.03, 1] : 1, rotate: horno ? 0 : i ? 4 : -4 }} transition={{ duration: horno ? 3 : 0.5 }}>
              <Dibujo g={g} horneada={lista} />
              <figcaption>{galletas.nombres[i]}</figcaption>
            </motion.figure>
          ))}
        </div>
        <AnimatePresence>
          {lista ? (
            <motion.div key="mensaje" className="momento" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h3 className="momento-titulo">{galletas.titulo}</h3>
              <p>{galletas.mensaje}</p>
            </motion.div>
          ) : (
            <p className="galletas-estado" role="status">Horneando…</p>
          )}
        </AnimatePresence>
        {lista && (
          <button ref={boton} type="button" className="btn btn-gold" onClick={() => setLista(false)}>
            Cambiar la decoración
          </button>
        )}
      </div>
    );
  }

  const g = hechas[quien];
  const otra = 1 - quien;

  return (
    <div className="galletas">
      <div className="galletas-fila" role="group" aria-label="Qué galleta decoras">
        {galletas.nombres.map((nombre, i) => (
          <button key={nombre} type="button" className="chip" aria-pressed={quien === i} onClick={() => { setQuien(i); setCual(0); }}>
            Galleta de {nombre} {completa(hechas[i]) ? '✓' : ''}
          </button>
        ))}
      </div>

      <div className="galletas-tabla">
        <motion.div key={`${quien}-${g.join()}`} initial={{ scale: 0.97 }} animate={{ scale: 1 }}>
          <Dibujo g={g} />
        </motion.div>
      </div>

      <div className="galletas-fila" role="group" aria-label="Adorno">
        {adornos.map((a, i) => (
          <button key={a.nombre} type="button" className="chip" aria-pressed={cual === i} onClick={() => setCual(i)}>
            {a.nombre}
          </button>
        ))}
      </div>
      <div className="galletas-fila" role="group" aria-label={adornos[cual].nombre}>
        {adornos[cual].opciones.map((o, i) => (
          <button
            key={o}
            type="button"
            className="chip chip-opcion"
            aria-pressed={g[cual] === i}
            onClick={() => {
              poner(i);
              // pasa solo al siguiente adorno que falte
              const falta = g.findIndex((v, j) => j !== cual && v < 0);
              if (g[cual] < 0 && falta >= 0) setCual(falta);
            }}
          >
            {o}
          </button>
        ))}
      </div>

      {completa(g) && !completa(hechas[otra]) ? (
        <button type="button" className="btn btn-gold" onClick={() => { setQuien(otra); setCual(0); }}>
          Ahora la de {galletas.nombres[otra]}
        </button>
      ) : (
        <button ref={boton} type="button" className="btn btn-gold" disabled={!hechas.every(completa)} onClick={() => setHorno(true)}>
          Al horno
        </button>
      )}
    </div>
  );
}
