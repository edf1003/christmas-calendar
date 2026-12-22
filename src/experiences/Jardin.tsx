import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PhotoBlock } from '../components/blocks/PhotoBlock';
import { carta, final, fotoFinal, inicio, recuerdos } from '../content/jardin';
import { grandFinale, hearts } from '../lib/celebrate';
import { Markdown } from '../lib/markdown';
import { useStored } from '../lib/storage';
import { EscenaJardin, FINAL, type Estado } from './jardin/EscenaJardin';
import { colorDia } from './jardin/Flor';
import Ramo from './Ramo';

type Fase = 'helado' | 'despierto' | 'final' | 'carta';

function Jardinero({ onClose, onFin }: { onClose: () => void; onFin: () => void }) {
  const [fase, setFase] = useState<Fase>('helado');
  const [brotes, setBrotes] = useState<number[]>([]);
  const [flor, setFlor] = useState<number | null>(null);
  const [grande, setGrande] = useState(false);
  const [frase, setFrase] = useState(-1);
  const [listo, setListo] = useState(false);
  const quieto = useReducedMotion();
  const cerrar = useRef<HTMLButtonElement>(null);
  // hueco que dejan los controles: ahí se encuadra el jardín
  const hueco = useRef<HTMLDivElement>(null);
  const estado = useRef<Estado>({ abre: Array(25).fill(0), templa: 0, final: 0 });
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

  const brota = useCallback((d: number) => {
    if (estado.current.abre[d]) return;
    estado.current.abre[d] = performance.now();
    setBrotes((b) => [...b, d]);
    setFlor(d);
    setGrande(false);
  }, []);

  const elegir = useCallback((d: number) => {
    if (!estado.current.abre[d] || estado.current.final) return;
    setFlor(d);
    setGrande(false);
  }, []);

  // con las 23 despiertas se derrite lo que quede
  useEffect(() => {
    if (brotes.length < 23 || fase !== 'helado') return;
    if (!estado.current.templa) estado.current.templa = performance.now();
    const t = window.setTimeout(() => setFase('despierto'), 1800);
    return () => window.clearTimeout(t);
  }, [brotes, fase]);

  // por si no quiere (o no puede) ir con el dedo: se derrite solo
  const derretir = () => {
    estado.current.templa = performance.now();
    const faltan = Array.from({ length: 23 }, (_, i) => i + 1).filter((d) => !estado.current.abre[d]);
    faltan.forEach((d, i) => window.setTimeout(() => brota(d), 500 + i * 170));
  };

  const abrirUltima = () => {
    const ya = performance.now() - (quieto ? FINAL.fin * 1000 : 0);
    estado.current.abre[24] = ya;
    estado.current.final = ya;
    setFlor(null);
    setFase('final');
  };

  useEffect(() => {
    if (fase !== 'final' || frase === 3) return;
    const s = quieto ? 0 : 1000;
    const ts = [
      window.setTimeout(() => setFrase(0), 1 * s),
      window.setTimeout(() => setFrase(1), 4.4 * s),
      window.setTimeout(() => setFrase(2), 8.4 * s),
      window.setTimeout(() => {
        hearts({ x: 0.5, y: 0.5 });
        grandFinale();
      }, FINAL.fuegos * s),
      window.setTimeout(() => {
        setFrase(3);
        onFin();
      }, FINAL.fin * s),
    ];
    return () => ts.forEach((t) => window.clearTimeout(t));
    // las frases van con el reloj del final, no se reinician al cambiar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, onFin, quieto]);

  const r = flor ? recuerdos[flor - 1] : null;

  return (
    <div className="jardin" role="dialog" aria-modal="true" aria-label="El jardín de diciembre">
      <div className="jardin-escena">
        <EscenaJardin estado={estado} hueco={hueco} elegida={fase === 'final' ? null : flor} onBrota={brota} onElegir={elegir} onListo={marcarListo} />
      </div>
      <motion.div className="jardin-velo" initial={{ opacity: 1 }} animate={{ opacity: listo ? 0 : 1 }} transition={{ duration: 1.6 }} />
      <div ref={hueco} className="jardin-hueco" />

      {fase === 'helado' && (
        <p className="jardin-cuenta" role="status">
          {brotes.length} de 23 flores
        </p>
      )}
      <button ref={cerrar} type="button" className="icon-btn jardin-cerrar" onClick={onClose} aria-label="Cerrar">
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {(fase === 'helado' || fase === 'despierto') && (
        <div className="jardin-panel">
          <div className="jardin-tarjeta" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {r ? (
                <motion.div key={flor} className="jardin-recuerdo" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  {r.foto && (
                    <button type="button" className="jardin-foto" onClick={() => setGrande(true)} aria-label={`Ver la foto de ${r.titulo}`}>
                      <img src={r.foto} alt="" />
                    </button>
                  )}
                  <div>
                    <p className="kicker" style={{ color: colorDia(flor!) }}>
                      {flor} de diciembre
                    </p>
                    <h3>{r.titulo}</h3>
                    <p>{r.texto}</p>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="inicio" exit={{ opacity: 0 }}>
                  <h3>{inicio.titulo}</h3>
                  <p>{inicio.texto}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {fase === 'despierto' ? (
            <motion.div className="jardin-ultima" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <button type="button" className="btn btn-gold" onClick={abrirUltima}>
                Abrir la última flor
              </button>
              <p>Toca cualquiera para volver a verla.</p>
            </motion.div>
          ) : (
            <button type="button" className="jardin-atajo" onClick={derretir} disabled={!!estado.current.templa}>
              Derretir toda la nieve
            </button>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {grande && r?.foto && (
          <motion.button key="foto" type="button" className="jardin-ampliada" onClick={() => setGrande(false)} aria-label="Cerrar la foto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <img src={r.foto} alt="" />
          </motion.button>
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
      <button type="button" className="jardin-portada" data-dia={visto || undefined} onClick={() => setAbierto(true)}>
        <img src={visto ? '/jardin/amanecer.webp' : '/jardin/noche.webp'} alt="" width={1000} height={1200} />
        <span className="jardin-portada-aire" aria-hidden />
        <span className="jardin-portada-texto">
          <small>{visto ? 'Veinticuatro flores' : '24 de diciembre'}</small>
          <strong>El jardín de diciembre</strong>
          <span className="btn btn-gold">{visto ? 'Volver al jardín' : 'Entrar en el jardín'}</span>
        </span>
      </button>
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
      {abierto && createPortal(<Jardinero onClose={cerrar} onFin={fin} />, document.body)}
    </div>
  );
}
