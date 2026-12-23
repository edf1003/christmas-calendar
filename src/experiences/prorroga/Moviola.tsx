import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { moviola } from '../../content/prorroga';
import { burst, hearts } from '../../lib/celebrate';
import { grada, rebobinar, tic } from '../../lib/sonido';

const MARCO = 4 / 5;

const trazoAMano = (x: number, y: number, w: number, h: number) =>
  Array.from({ length: 41 }, (_, i) => {
    const a = -2.1 + (i / 40) * Math.PI * 2.16;
    const r = 1 + (i / 40) * 0.09;
    return `${i ? 'L' : 'M'}${(x + w / 2 + (Math.cos(a) * w * r) / 2).toFixed(2)} ${(y + h / 2 + (Math.sin(a) * h * r) / 2).toFixed(2)}`;
  }).join('');

/** Una jugada: la foto cubre el marco, se rebobina, entra despacio y se dibuja encima. */
function Jugada({ i, onMarca }: { i: number; onMarca: () => void }) {
  const j = moviola[i];
  const [aspecto, setAspecto] = useState(0);
  const [fase, setFase] = useState<'rebobina' | 'lento' | 'marca'>('rebobina');
  const quieto = useReducedMotion();
  const [tx, ty, tw, th] = j.trazo;
  const [px, py] = j.centro ?? [tx + tw / 2, ty + th / 2];
  const zoom = j.zoom ?? 1.16;
  const video = useRef<HTMLVideoElement>(null);
  const [fija, setFija] = useState(false);
  const medir = (w: number, h: number) => w && setAspecto(w / h);

  useEffect(() => {
    if (!aspecto) return;
    rebobinar();
    const a = window.setTimeout(
      () => {
        setFase('lento');
        const v = video.current;
        if (!v) return;
        v.playbackRate = 0.62;
        v.play().catch((e: DOMException) => e.name === 'NotAllowedError' && setFija(true));
      },
      quieto ? 0 : 700,
    );
    const b = window.setTimeout(
      () => {
        setFase('marca');
        tic(4);
        onMarca();
      },
      // en el vídeo se espera al beso
      quieto ? 0 : j.video ? 4200 : 2300,
    );
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [aspecto, j.video, onMarca, quieto]);

  // tamaño «cover» en % del marco, desplazado para que el trazo quede lo más centrado posible
  const ancho = aspecto > MARCO ? (aspecto / MARCO) * 100 : 100;
  const alto = aspecto > MARCO ? 100 : (MARCO / aspecto) * 100;
  const mover = (tam: number, p: number) => Math.min(0, Math.max(100 - tam, 50 - (tam * p) / 100));

  return (
    <motion.div className="moviola-jugada" data-fase={fase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div
        className="moviola-foto"
        style={{ width: `${ancho}%`, height: `${alto}%`, left: `${mover(ancho, px)}%`, top: `${mover(alto, py)}%`, transformOrigin: `${px}% ${py}%`, opacity: aspecto ? 1 : 0 }}
        initial={{ scale: quieto ? zoom : zoom * 1.3 }}
        animate={{ scale: fase === 'rebobina' ? 1 : zoom }}
        transition={fase === 'rebobina' ? { duration: 0.6, ease: 'easeOut' } : { duration: 6, ease: 'linear' }}
      >
        {j.video ? (
          <video ref={video} src={j.video.src} poster={fija ? j.foto : j.video.inicio} muted playsInline preload="auto" onLoadedMetadata={(e) => medir(e.currentTarget.videoWidth, e.currentTarget.videoHeight)} />
        ) : (
          <img src={j.foto} alt="" onLoad={(e) => medir(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)} />
        )}
        <svg viewBox={`0 0 ${100 * (aspecto || 1)} 100`} aria-hidden>
          {/* círculo a mano alzada: no cierra exacto */}
          <motion.path
            d={trazoAMano(tx * aspecto, ty, tw * aspecto, th)}
            strokeWidth={aspecto > MARCO ? 1.1 : 0.8}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={fase === 'marca' ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.4, 0, 0.3, 1], opacity: { duration: 0.05 } }}
          />
        </svg>
      </motion.div>
      <span className="moviola-ruido" aria-hidden />
      <span className="moviola-rep">{fase === 'rebobina' ? '◀◀' : 'Cámara lenta'}</span>
    </motion.div>
  );
}

/** Día 28: las mejores jugadas del mes. */
export default function Moviola() {
  const [i, setI] = useState(0);
  const [vez, setVez] = useState(0);
  const [marcada, setMarcada] = useState(-1);
  const marco = useRef<HTMLDivElement>(null);
  const ultima = i === moviola.length - 1;
  const lista = marcada === i;
  const goles = Math.max(0, marcada + 1);

  const marca = useRef(() => undefined as void);
  marca.current = () => {
    setMarcada(i);
    if (ultima) {
      grada(3.5, 0.26);
      const r = marco.current?.getBoundingClientRect();
      const o = r ? { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height * 0.4) / innerHeight } : { x: 0.5, y: 0.4 };
      burst(o);
      hearts(o);
    }
  };
  const avisar = useRef(() => marca.current()).current;

  const ir = (n: number) => {
    setI(n);
    setVez((v) => v + 1);
    setMarcada(Math.min(marcada, n - 1));
  };

  return (
    <div className="moviola">
      <div className="moviola-tanteo">
        <span>Nosotros</span>
        <motion.b key={goles} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          {goles}
        </motion.b>
        <b>0</b>
        <span>Distancia</span>
      </div>
      <div ref={marco} className="moviola-marco">
        <AnimatePresence initial={false}>
          <Jugada key={`${i}-${vez}`} i={i} onMarca={avisar} />
        </AnimatePresence>
        <AnimatePresence>
          {ultima && lista && (
            <motion.p className="moviola-gol" aria-label="¡Gol!" exit={{ opacity: 0 }}>
              {[...'¡GOOOL!'].map((l, k) => (
                <motion.span key={k} aria-hidden initial={{ y: 70, opacity: 0, scale: 0.4 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 12, delay: 0.15 + k * 0.06 }}>
                  {l}
                </motion.span>
              ))}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <div className="moviola-texto" aria-live="polite">
        <span>{moviola[i].min}</span>
        <h3>{moviola[i].titulo}</h3>
        <motion.p initial={false} animate={{ opacity: lista ? 1 : 0, y: lista ? 0 : 8 }} transition={{ duration: 0.4 }}>
          {moviola[i].texto}
        </motion.p>
      </div>
      <div className="moviola-botones">
        <button type="button" className="btn btn-ghost" onClick={() => ir(i)}>
          Repetir
        </button>
        <button type="button" className="btn btn-gold" onClick={() => ir(ultima ? 0 : i + 1)}>
          {ultima ? 'Desde el principio' : 'Siguiente jugada'}
        </button>
      </div>
    </div>
  );
}
