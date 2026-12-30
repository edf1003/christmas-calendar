import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { amanecer, temporada } from '../../content/prorroga';
import { Markdown } from '../../lib/markdown';
import { despertar } from '../../lib/sonido';
import { useStored } from '../../lib/storage';
import { Amanecer } from './amanecer/Amanecer';
import { Bahia } from './amanecer/Cielo';
import { Polaroid } from './Polaroid';

/** 1 de enero: la portada del amanecer y, cuando ya lo ha visto, la carta y la temporada para releerlas. */
export default function Temporada() {
  const [abierto, setAbierto] = useState(false);
  const [visto, setVisto] = useStored('amanecer-visto', false);
  const quieto = useReducedMotion();
  const cerrar = useCallback(() => setAbierto(false), []);
  const marcar = useCallback(() => setVisto(true), [setVisto]);

  return (
    <div className="temporada">
      <div className="temporada-portada">
        <span className="temporada-sol" aria-hidden />
        <Bahia />
        <h3>{amanecer.titulo}</h3>
        <p>{amanecer.aviso}</p>
        <button
          type="button"
          className="btn btn-gold"
          onClick={() => {
            despertar();
            setAbierto(true);
          }}
        >
          {visto ? amanecer.repetir : amanecer.empezar}
        </button>
      </div>

      {visto && (
        <>
          <div className="block-text">
            <Markdown md={temporada.carta} />
          </div>

          <section className="temporada-lista">
            <h3>{temporada.titulo}</h3>
            <ul>
              {temporada.jornadas.map((j, i) => (
                <motion.li key={j.que} initial={quieto ? false : { opacity: 0, x: i % 2 ? 40 : -40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}>
                  <small>{j.cuando}</small>
                  <strong>{j.que}</strong>
                  <span>{j.donde}</span>
                </motion.li>
              ))}
            </ul>
          </section>

          <section className="temporada-lista temporada-plantilla">
            <h3>{temporada.plantilla.titulo}</h3>
            <Polaroid src={temporada.plantilla.src} pie={temporada.plantilla.pie} giro={-2} />
          </section>
        </>
      )}

      <AnimatePresence>{abierto && <Amanecer key="amanecer" onClose={cerrar} onVisto={marcar} />}</AnimatePresence>
    </div>
  );
}
