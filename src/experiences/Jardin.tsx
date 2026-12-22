import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PhotoBlock } from '../components/blocks/PhotoBlock';
import { MiniFlower } from '../components/MiniFlower';
import { carta, final, fotoFinal, recuerdos, tramos } from '../content/jardin';
import { grandFinale, hearts } from '../lib/celebrate';
import { Markdown } from '../lib/markdown';
import { useStored } from '../lib/storage';
import { EscenaJardin, FINAL, paradas, type Estado } from './jardin/EscenaJardin';
import { colorDia } from './jardin/Flor';
import Ramo from './Ramo';

const PASEO_MS = 7600;
/** 0 = salida, 1-4 = tramos de flores, 5 = el claro con la última. */
const CLARO = 5;

type Fase = 'andando' | 'parada' | 'final' | 'carta';

function Camino({ onClose, onFin }: { onClose: () => void; onFin: () => void }) {
  const [parada, setParada] = useState(0);
  const [fase, setFase] = useState<Fase>('parada');
  const [flor, setFlor] = useState<number | null>(null);
  const [frase, setFrase] = useState(-1);
  const [listo, setListo] = useState(false);
  const quieto = useReducedMotion();
  const cerrar = useRef<HTMLButtonElement>(null);
  const estado = useRef<Estado>({ paseo: { de: 0, a: 0, t0: 0, ms: 0 }, abre: Array(25).fill(0), final: 0 });
  const marcarListo = useCallback(() => setListo(true), []);

  useEffect(() => {
    cerrar.current?.focus({ preventScroll: true });
    // Escape cierra solo el jardín, no la puerta que hay debajo
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  useEffect(() => {
    recuerdos.forEach((r) => r.foto && (new Image().src = r.foto));
    new Image().src = fotoFinal.src;
  }, []);

  // al llegar, las flores del tramo se abren una detrás de otra
  useEffect(() => {
    if (fase !== 'andando') return;
    const t = window.setTimeout(() => {
      const tramo = tramos[parada - 1];
      if (tramo) {
        for (let d = tramo.de; d <= tramo.a; d++) estado.current.abre[d] = performance.now() + (quieto ? -5000 : (d - tramo.de) * 420);
      }
      setFase('parada');
    }, estado.current.paseo.ms);
    return () => window.clearTimeout(t);
  }, [fase, parada, quieto]);

  const andar = () => {
    estado.current.paseo = { de: paradas[parada], a: paradas[parada + 1], t0: performance.now(), ms: quieto ? 0 : PASEO_MS };
    setFlor(null);
    setParada(parada + 1);
    setFase('andando');
  };

  const abrirUltima = () => {
    const ya = performance.now() - (quieto ? FINAL.fin * 1000 : 0);
    estado.current.abre[24] = ya;
    estado.current.final = ya;
    setFase('final');
  };

  useEffect(() => {
    if (fase !== 'final') return;
    const paso = quieto ? 0 : 1000;
    const ts = [
      window.setTimeout(() => setFrase(0), 1 * paso),
      window.setTimeout(() => setFrase(1), 4.2 * paso),
      window.setTimeout(() => setFrase(2), 7.6 * paso),
      window.setTimeout(() => {
        hearts({ x: 0.5, y: 0.5 });
        grandFinale();
      }, FINAL.fuegos * paso),
      window.setTimeout(() => {
        setFrase(3);
        onFin();
      }, FINAL.fin * paso),
    ];
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [fase, onFin, quieto]);

  const elegir = useCallback(
    (d: number) => {
      if (fase !== 'parada' || !estado.current.abre[d]) return;
      setFlor(d);
    },
    [fase],
  );

  const tramo = tramos[parada - 1];
  const r = flor ? recuerdos[flor - 1] : null;

  return (
    <div className="jardin" role="dialog" aria-modal="true" aria-label="El jardín de diciembre">
      <div className="jardin-escena">
        <EscenaJardin estado={estado} elegida={flor} onElegir={elegir} onListo={marcarListo} />
      </div>
      <motion.div className="jardin-velo" initial={{ opacity: 1 }} animate={{ opacity: listo ? 0 : 1 }} transition={{ duration: 1.4 }} />

      <button ref={cerrar} type="button" className="icon-btn jardin-cerrar" onClick={onClose} aria-label="Cerrar">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <AnimatePresence mode="wait">
        {fase === 'parada' && (
          <motion.div key={`p${parada}`} className="jardin-panel" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.4 }}>
            {parada === 0 && (
              <div className="jardin-tarjeta">
                <h3>El jardín de diciembre</h3>
                <p>Cada puerta dejó una flor. Vamos a verlas.</p>
              </div>
            )}
            {tramo && (
              <>
                {r?.foto && (
                  <AnimatePresence mode="wait">
                    <motion.img key={r.foto} className="jardin-foto" src={r.foto} alt="" initial={{ opacity: 0, rotate: 6, y: 20 }} animate={{ opacity: 1, rotate: -2.5, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
                  </AnimatePresence>
                )}
                <div className="jardin-tarjeta" aria-live="polite">
                  {r ? (
                    <motion.div key={flor} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <p className="kicker" style={{ color: colorDia(flor!) }}>
                        {flor} de diciembre
                      </p>
                      <h3>{r.titulo}</h3>
                      <p>{r.texto}</p>
                    </motion.div>
                  ) : (
                    <>
                      <h3>{tramo.titulo}</h3>
                      <p>Toca una flor para volver a ese día.</p>
                    </>
                  )}
                  <div className="jardin-flores" role="group" aria-label="Flores de este tramo">
                    {Array.from({ length: tramo.a - tramo.de + 1 }, (_, i) => tramo.de + i).map((d) => (
                      <button key={d} type="button" aria-pressed={flor === d} aria-label={`Flor del ${d} de diciembre`} onClick={() => elegir(d)}>
                        <MiniFlower day={d} size={34} />
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
            {parada === CLARO && (
              <div className="jardin-tarjeta">
                <p className="kicker">24 de diciembre</p>
                <h3>{final.antes}</h3>
              </div>
            )}
            {parada < CLARO ? (
              <button type="button" className="btn btn-gold" onClick={andar}>
                {parada === 0 ? 'Empezar el paseo' : 'Seguir andando'}
              </button>
            ) : (
              <button type="button" className="btn btn-gold" onClick={abrirUltima}>
                Abrir la última flor
              </button>
            )}
          </motion.div>
        )}

        {fase === 'final' && frase >= 0 && (
          <motion.div key={`f${frase}`} className="jardin-frase" data-ultima={frase === 3 || undefined} role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
            {frase < 3 ? (
              <p>{final.frases[frase]}</p>
            ) : (
              <>
                <h3>{final.titulo}</h3>
                <button type="button" className="btn btn-gold" onClick={() => setFase('carta')}>
                  Leer la carta
                </button>
              </>
            )}
          </motion.div>
        )}

        {fase === 'carta' && (
          <motion.div key="carta" className="jardin-carta" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }} transition={{ duration: 0.6 }}>
            <article>
              <Markdown md={carta} />
              <PhotoBlock {...fotoFinal} />
              <button type="button" className="btn" onClick={() => setFase('final')}>
                Volver al ramo
              </button>
            </article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Día 24: las flores de las 24 puertas, el ramo y la carta. */
export default function Jardin() {
  const [abierto, setAbierto] = useState(false);
  const [visto, setVisto] = useStored('jardin-visto', false);
  const cerrar = useCallback(() => setAbierto(false), []);
  const fin = useCallback(() => setVisto(true), [setVisto]);

  return (
    <div className="jardin-puerta">
      <div className="jardin-portada">
        <div className="jardin-ramillete" aria-hidden>
          {[3, 20, 6, 1, 18].map((d, i) => (
            <span key={d} style={{ transform: `translateY(${[10, -4, 6, -10, 8][i]}px)` }}>
              <MiniFlower day={d} size={58} />
            </span>
          ))}
        </div>
        <button type="button" className="btn btn-gold" onClick={() => setAbierto(true)}>
          {visto ? 'Volver al jardín' : 'Entrar en el jardín'}
        </button>
      </div>
      {visto ? (
        <>
          <div className="block-text">
            <Markdown md={carta} />
          </div>
          <PhotoBlock {...fotoFinal} />
          <Ramo day={24} />
        </>
      ) : (
        <button type="button" className="jardin-atajo" onClick={fin}>
          Ir directa a la carta
        </button>
      )}
      {abierto && createPortal(<Camino onClose={cerrar} onFin={fin} />, document.body)}
    </div>
  );
}
