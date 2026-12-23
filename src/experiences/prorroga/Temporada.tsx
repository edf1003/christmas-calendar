import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Marcador } from '../../components/prorroga/Marcador';
import { temporada } from '../../content/prorroga';
import { grandFinale } from '../../lib/celebrate';
import { Markdown } from '../../lib/markdown';
import { golpe, silbatazo } from '../../lib/sonido';
import { Fuegos, type MandoFuegos } from './Fuegos';
import { Polaroid } from './Polaroid';

/** 1 de enero: fuegos artificiales donde toque, la temporada que viene, la carta y el último cartel. */
export default function Temporada() {
  const mando = useRef<MandoFuegos>(null);
  const cielo = useRef<HTMLButtonElement>(null);
  const [n, setN] = useState(0);
  const [infinito, setInfinito] = useState(false);
  const quieto = useReducedMotion();

  const lanzar = (x: number, y: number) => {
    mando.current?.lanzar(x, y, n < temporada.cielo.length ? temporada.cielo[n] : undefined);
    setN((v) => v + 1);
  };

  // el primero sale solo, para que se entienda qué hace el cielo
  useEffect(() => {
    if (quieto) return;
    const id = window.setTimeout(() => {
      const c = cielo.current;
      if (c) mando.current?.lanzar(c.clientWidth * 0.5, c.clientHeight * 0.32);
    }, 1100);
    return () => window.clearTimeout(id);
  }, [quieto]);

  const acabar = () => {
    silbatazo(0.5);
    setInfinito(true);
    window.setTimeout(() => {
      golpe();
      grandFinale();
    }, 700);
  };

  return (
    <div className="temporada">
      <button
        ref={cielo}
        type="button"
        className="temporada-cielo"
        aria-label={temporada.pista}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const raton = e.detail > 0;
          lanzar(raton ? e.clientX - r.left : r.width / 2, raton ? Math.min(r.height * 0.6, e.clientY - r.top) : r.height * 0.35);
        }}
      >
        <Fuegos ref={mando} className="temporada-fuegos" solo={n >= temporada.cielo.length && !quieto} />
        {/* la ópera y el puente: el lado del mundo desde el que ella estrena el año */}
        <svg viewBox="0 0 400 110" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <path d="M150 88C190 20 300 20 344 88M150 88C196 44 296 44 344 88" fill="none" stroke="#0b0f2b" strokeWidth="5" />
          <path d="M176 86V58M200 86V44M224 86V35M247 86V32M270 86V35M294 86V44M318 86V58" stroke="#0b0f2b" strokeWidth="2.500" />
          <path d="M136 60h14v30h-14zM344 60h14v30h-14zM120 84H400v6H120z" fill="#0b0f2b" />
          <path d="M18 88C22 60 40 42 60 36C52 54 54 74 62 88zM48 88C54 58 74 38 98 32C88 52 88 74 96 88zM86 88C90 66 106 52 124 48C116 62 116 78 122 88z" fill="#141b45" />
          <path d="M0 88H400V110H0z" fill="#080b22" />
          <path d="M20 96H90M130 100H230M250 95H330M60 104H120" stroke="#ffd98c" strokeWidth="1.400" opacity="0.35" strokeLinecap="round" />
        </svg>
        {n < temporada.cielo.length && (
          <span className="temporada-pista" key={n}>
            {n === 0 ? temporada.pista : 'Otra vez'}
          </span>
        )}
      </button>

      <section className="temporada-lista temporada-plantilla">
        <h3>{temporada.plantilla.titulo}</h3>
        <Polaroid src={temporada.plantilla.src} pie={temporada.plantilla.pie} giro={-2} />
      </section>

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

      <div className="block-text">
        <Markdown md={temporada.carta} />
      </div>

      <div className="temporada-fin">
        <AnimatePresence mode="wait">
          {infinito ? (
            <motion.div key="si" initial={quieto ? false : { y: 90, opacity: 0, rotate: -7 }} animate={{ y: 0, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 170, damping: 11 }}>
              <div className="temporada-cartel">
                <Marcador texto="+∞" label="Más infinito" cols={34} filas={18} />
              </div>
              <p>{temporada.infinito}</p>
            </motion.div>
          ) : (
            <motion.button key="no" type="button" className="btn btn-gold" onClick={acabar} exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}>
              {temporada.boton}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
