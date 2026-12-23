import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useRef, useState } from 'react';
import { noel } from '../../content/prorroga';
import { hearts } from '../../lib/celebrate';
import { Markdown } from '../../lib/markdown';
import { tic } from '../../lib/sonido';
import { useStored } from '../../lib/storage';
import { Lienzo } from '../camino/Lienzo';
import SalonNoel, { type Pista, type Reloj, type Toque } from './SalonNoel';

const PISTAS = Object.keys(noel.pistas) as Pista[];
type Fase = 'duerme' | 'huye' | 'carta' | 'leida';

/** Día 25: Papá Noel se ha quedado dormido en el sillón. Ella curiosea y encuentra una carta. */
export default function Noel() {
  const [visto, setVisto] = useStored('noel-visto', false);
  const [fase, setFase] = useState<Fase>(visto ? 'leida' : 'duerme');
  const [vistas, setVistas] = useState<Pista[]>([]);
  const [ficha, setFicha] = useState<{ titulo: string; texto: string }>(noel.empieza);
  const [grito, setGrito] = useState(false);
  const reloj = useRef<Reloj>({ huida: visto ? 1 : 0, mueve: {} });
  const suenos = useRef(0);
  const papel = useRef<HTMLDivElement>(null);
  const quieto = useReducedMotion();
  const abierto = vistas.length === PISTAS.length;

  const tocar = useCallback(
    (que: Toque) => {
      if (reloj.current.huida) return;
      reloj.current.mueve[que] = performance.now();
      if (que === 'noel') {
        setFicha({ titulo: 'Habla en sueños', texto: noel.suenos[suenos.current++ % noel.suenos.length] });
        tic(-14);
        return;
      }
      if (que === 'saco') {
        if (vistas.length < PISTAS.length) {
          setFicha({ titulo: 'El saco', texto: 'Parece vacío. Mira antes lo demás.' });
          return;
        }
        reloj.current.huida = performance.now();
        setFase('huye');
        setGrito(true);
        window.setTimeout(() => setGrito(false), 1900);
        return;
      }
      const nuevas = vistas.includes(que) ? vistas : [...vistas, que];
      tic(nuevas.length * 3);
      setVistas(nuevas);
      setFicha(noel.pistas[que]);
      if (nuevas.length === PISTAS.length && nuevas !== vistas) window.setTimeout(() => !reloj.current.huida && setFicha(noel.saco), 4200);
    },
    [vistas],
  );
  const posada = useCallback(() => setFase((f) => (f === 'huye' ? 'carta' : f)), []);

  const leer = () => {
    setFase('leida');
    setVisto(true);
    hearts({ x: 0.5, y: 0.6 });
    window.setTimeout(() => papel.current?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' }), 120);
  };
  const otra = () => {
    reloj.current = { huida: 0, mueve: {} };
    setVistas([]);
    setFicha(noel.empieza);
    setFase('duerme');
    papel.current?.closest('.sheet-body, .overview-card')?.scrollTo?.({ top: 0, behavior: quieto ? 'auto' : 'smooth' });
  };

  const f = fase === 'carta' ? noel.cae : ficha;
  return (
    <div className="noel">
      <div className="noel-escena">
        <Lienzo>{() => <SalonNoel reloj={reloj} vistas={vistas} abierto={abierto} onTocar={tocar} onPosada={posada} />}</Lienzo>
        <AnimatePresence>
          {grito && (
            <motion.p className="noel-grito" role="status" initial={{ scale: 0.3, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}>
              {noel.despierta}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {fase === 'duerme' && (
        <div className="sr-only">
          {[...PISTAS, 'saco' as const, 'noel' as const].map((p) => (
            <button key={p} type="button" onClick={() => tocar(p)}>
              {p === 'noel' ? 'Papá Noel' : p === 'saco' ? 'El saco' : noel.pistas[p].titulo}
            </button>
          ))}
        </div>
      )}
      {(fase === 'duerme' || fase === 'huye') && (
        <ul className="noel-cuenta" aria-label={`${vistas.length} de ${PISTAS.length} cosas encontradas`}>
          {PISTAS.map((p, i) => (
            <li key={p} data-si={i < vistas.length || undefined} />
          ))}
        </ul>
      )}
      {fase !== 'leida' && (
        <div className="noel-ficha" aria-live="polite">
          <AnimatePresence initial={false}>
            {fase !== 'huye' && (
              <motion.div key={f.titulo + f.texto} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.28 }}>
                <h3>{f.titulo}</h3>
                <p>{f.texto}</p>
                {fase === 'carta' && (
                  <button type="button" className="btn btn-gold" onClick={leer}>
                    {noel.boton}
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {fase === 'leida' && (
        <>
          <motion.div ref={papel} className="noel-carta" initial={visto && !vistas.length ? false : { opacity: 0, y: 60, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -0.6 }} transition={{ type: 'spring', stiffness: 110, damping: 15 }}>
            <svg className="noel-sello" viewBox="0 0 60 60" aria-hidden>
              <circle cx="30" cy="30" r="25" fill="none" stroke="#c8283c" strokeWidth="2.5" strokeDasharray="4 3" />
              <path d="M30 43s-13-8-13-17c0-9 10-9 13-2 3-7 13-7 13 2 0 9-13 17-13 17z" fill="#c8283c" />
            </svg>
            <Markdown md={noel.carta} />
          </motion.div>
          <button type="button" className="btn btn-ghost noel-otra" onClick={otra}>
            {noel.otra}
          </button>
        </>
      )}
    </div>
  );
}
