import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { comite, tarjetas } from '../../content/prorroga';
import { golpe, silbatazo, tic } from '../../lib/sonido';
import { hearts } from '../../lib/celebrate';

type Fase = 'bolsillo' | 'fuera' | 'sentencia';

/** Día 29: el árbitro saca una tarjeta del bolsillo por cada falta. Se puede recurrir. Da igual. */
export default function Comite() {
  const [i, setI] = useState(0);
  const [fase, setFase] = useState<Fase>('bolsillo');
  const [recurso, setRecurso] = useState<string | null>(null);
  const [recursos, setRecursos] = useState(0);
  const quieto = useReducedMotion();
  const t = tarjetas[i];
  const ultima = i === tarjetas.length - 1;

  const sacar = () => {
    if (fase !== 'bolsillo') return;
    silbatazo(t.color === 'roja' ? 0.9 : 0.35);
    setFase('fuera');
  };
  const seguir = () => {
    setRecurso(null);
    if (ultima) {
      setFase('sentencia');
      golpe();
      window.setTimeout(() => hearts({ x: 0.5, y: 0.45 }), 500);
      return;
    }
    tic(i * 2);
    setI(i + 1);
    setFase('bolsillo');
  };
  const recurrir = () => {
    setRecurso(comite.recursos[recursos % comite.recursos.length]);
    setRecursos((r) => r + 1);
    golpe();
  };
  const otra = () => {
    setI(0);
    setFase('bolsillo');
  };

  return (
    <div className="comite">
      <div className="comite-escena" data-roja={(fase === 'fuera' && t.color === 'roja') || undefined}>
        <img src="/prorroga/arbitro.webp" alt="" width={780} height={860} />
        <span className="comite-sombra" data-si={fase !== 'bolsillo' || undefined} />
        <AnimatePresence mode="popLayout">
          {fase !== 'sentencia' && (
            <motion.button
              key={i}
              type="button"
              className="comite-tarjeta"
              data-color={t.color}
              onClick={sacar}
              disabled={fase === 'fuera'}
              aria-label={fase === 'bolsillo' ? comite.boton : `Tarjeta ${t.color} a ${t.a}: ${t.falta}`}
              initial={{ scale: 0.13, x: '-17%', y: '24%', rotateY: 0, rotateZ: -4, opacity: 0 }}
              animate={
                fase === 'bolsillo'
                  ? { scale: 0.13, x: '-17%', y: quieto ? '14.5%' : ['24%', '13%', '14.5%'], rotateY: 0, rotateZ: -4, opacity: 1 }
                  : { scale: 1, x: '0%', y: '0%', rotateY: 180, rotateZ: 0, opacity: 1 }
              }
              exit={{ scale: 0.24, x: '0%', y: '78%', rotateZ: 14, opacity: 0, transition: { duration: 0.35 } }}
              transition={quieto ? { duration: 0 } : { type: 'spring', stiffness: 130, damping: 15, rotateY: { duration: 0.7, delay: 0.12, ease: [0.3, 0, 0.2, 1] } }}
            >
              <span className="comite-cara" />
              <span className="comite-dorso">
                <small>Tarjeta {t.color} a {t.a}</small>
                <strong>{t.falta}</strong>
                <span>{t.detalle}</span>
                <AnimatePresence>
                  {recurso && (
                    <motion.em key={recursos} initial={{ scale: 2.6, opacity: 0, rotate: 6 }} animate={{ scale: 1, opacity: 1, rotate: -11 }} transition={{ duration: 0.18, ease: [0.7, 0, 1, 0.6] }}>
                      Denegado
                    </motion.em>
                  )}
                </AnimatePresence>
              </span>
            </motion.button>
          )}
        </AnimatePresence>
        {/* el bolsillo tapa media tarjeta hasta que la saca */}
        {fase === 'bolsillo' && <img className="comite-bolsillo" src="/prorroga/arbitro.webp" alt="" />}
        <AnimatePresence>
          {fase === 'sentencia' && (
            <motion.div className="comite-abanico" initial="a" animate="b" aria-hidden>
              {tarjetas.map((c, k) => (
                <motion.span
                  key={k}
                  data-color={c.color}
                  variants={{ a: { rotate: 0, y: 160, opacity: 0 }, b: { rotate: (k - 2.5) * 12.5, y: 0, opacity: 1 } }}
                  transition={{ type: 'spring', stiffness: 170, damping: 14, delay: 0.1 + k * 0.07 }}
                >
                  {c.a[0]}
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="comite-cuenta" aria-label={`${i + (fase === 'bolsillo' ? 0 : 1)} de ${tarjetas.length} tarjetas`}>
        {tarjetas.map((c, k) => (
          <i key={k} data-color={c.color} data-si={k < i || (k === i && fase !== 'bolsillo') || undefined} />
        ))}
      </div>

      {fase === 'bolsillo' && (
        <button type="button" className="btn btn-gold" onClick={sacar}>
          {comite.boton}
        </button>
      )}
      {fase === 'fuera' && (
        <>
          <p className="comite-recurso" aria-live="polite">
            {recurso ?? '\u00a0'}
          </p>
          <div className="moviola-botones">
            <button type="button" className="btn btn-ghost" onClick={recurrir}>
              {comite.recurso}
            </button>
            <button type="button" className="btn btn-gold" onClick={seguir}>
              {ultima ? 'Oír la sentencia' : comite.otra}
            </button>
          </div>
        </>
      )}
      {fase === 'sentencia' && (
        <motion.div className="comite-sentencia" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 }}>
          <h3>{comite.sancion}</h3>
          <p>{comite.texto}</p>
          <button type="button" className="btn btn-ghost" onClick={otra}>
            Volver a sacarlas
          </button>
        </motion.div>
      )}
    </div>
  );
}
