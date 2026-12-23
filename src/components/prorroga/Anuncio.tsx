import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { arbitro, varRevision } from '../../content/prorroga';
import { burst, grandFinale } from '../../lib/celebrate';
import { isPreview } from '../../lib/clock';
import { foco, golpe, grada, pinganillo, rebobinar, setMudo, silbatazo, tecla, tic, useMudo } from '../../lib/sonido';
import { T } from './guion';
import { Marcador } from './Marcador';

const Estadio = lazy(() => import('./Estadio'));

class Red extends Component<{ children: ReactNode; onFallo: () => void }, { mal: boolean }> {
  state = { mal: false };
  static getDerivedStateFromError() {
    return { mal: true };
  }
  componentDidCatch() {
    this.props.onFallo();
  }
  render() {
    return this.state.mal ? null : this.props.children;
  }
}

/** Subtítulos: desde qué segundo se ve cada uno. */
const SUBTITULOS: [number, string][] = [
  [0, ''],
  [T.pita + 0.2, arbitro.pita],
  [T.acabo, arbitro.acabo],
  [T.finAcabo + 0.4, ''],
  [T.oreja, arbitro.oreja],
  [T.suelta, arbitro.gesto],
  [T.entra, ''],
  [T.ocho + 0.3, arbitro.ocho],
  [T.finBaile, ''],
  [T.pita2 + 0.2, arbitro.sigue],
  [T.fin - 0.5, ''],
];

const SONIDOS: [number, () => void][] = [
  ...T.focos.map((s) => [s, foco] as [number, () => void]),
  // tres pitidos: el final de un partido
  [T.pita, () => silbatazo(0.28)],
  [T.pita + 0.38, () => silbatazo(0.28)],
  [T.pita + 0.76, () => silbatazo(0.6)],
  [T.pinganillo, pinganillo],
  [T.frente, golpe],
  [T.ocho, () => grada(4, 0.28)],
  [T.pita2, () => silbatazo(0.55)],
];

/** La repetición: rebobina hasta el principio y vuelve a pasar la jugada, más despacio al llegar al beso. */
function Repeticion({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [fija, setFija] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    rebobinar();
    v.playbackRate = 0.74;
    // en modo de bajo consumo el iPhone no deja reproducir: se queda la foto del beso
    v.play().catch((e: DOMException) => e.name === 'NotAllowedError' && setFija(true));
  }, []);
  if (fija) return <img src={varRevision.video.final} alt="" />;
  return (
    <video
      ref={ref}
      src={src}
      poster={varRevision.video.inicio}
      muted
      playsInline
      preload="auto"
      onTimeUpdate={(e) => e.currentTarget.currentTime > 1.75 && (e.currentTarget.playbackRate = 0.5)}
    />
  );
}

function Var({ video, onFin }: { video: string; onFin: () => void }) {
  const [paso, setPaso] = useState(0);
  const quieto = useReducedMotion();
  const { preguntas, foto } = varRevision;
  const enVideo = paso >= 2;

  useEffect(() => {
    rebobinar();
    const s = [1500, 3000, 4500, 6000].map((ms, i) =>
      window.setTimeout(() => {
        setPaso(i + 1);
        if (i < 3) tic(i * 3);
        else golpe();
      }, ms),
    );
    const f = window.setTimeout(onFin, 8700);
    return () => [...s, f].forEach((x) => window.clearTimeout(x));
  }, [onFin]);

  return (
    <motion.div className="var" initial={{ opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.12 }} transition={{ duration: 0.28 }}>
      <div className="var-foto">
        <AnimatePresence initial={false}>
          {enVideo ? (
            <motion.div
              key="video"
              className="var-video"
              initial={quieto ? false : { opacity: 0, scale: 1.5, filter: 'brightness(2.2) saturate(0)' }}
              animate={{ opacity: 1, scale: 1.5, filter: 'brightness(1) saturate(1.05)' }}
              transition={{ duration: 0.4 }}
            >
              <Repeticion src={video} />
            </motion.div>
          ) : (
            <motion.img
              key="foto"
              src={foto.src}
              alt=""
              style={{ objectPosition: foto.centro, transformOrigin: '50% 100%' }}
              initial={quieto ? false : { opacity: 0, scale: foto.zoom * 1.2, filter: 'brightness(2.2) saturate(0)' }}
              animate={{ opacity: 1, scale: foto.zoom * 1.02, filter: 'brightness(0.92) saturate(1.05)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, scale: { duration: 4.5, ease: 'easeOut' } }}
            />
          )}
        </AnimatePresence>
        <span className="var-lineas" aria-hidden />
        <span className="var-rebobina" aria-hidden />
        <span className="var-rep">{enVideo ? 'Cámara lenta' : 'Repetición'}</span>
        <svg className="var-esquinas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path d="M3 16V4h14M83 4h14v12M97 84v12H83M17 96H3V84" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="var-panel">
        <p className="var-titulo">
          <b>VAR</b> {varRevision.titulo}
        </p>
        <ul>
          {preguntas.map((q, i) => (
            <li key={q.p} data-visto={paso > i || undefined}>
              <span>{q.p}</span>
              <AnimatePresence>
                {paso > i && (
                  <motion.b data-no={q.r === 'No' || undefined} initial={quieto ? false : { scale: 2.4, opacity: 0, rotate: -14 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }}>
                    {q.r}
                  </motion.b>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
        <div className="var-decision" data-visto={paso > 3 || undefined}>
          <small>Decisión</small>
          <strong>{varRevision.decision}</strong>
        </div>
      </div>
    </motion.div>
  );
}

/** Versión sin 3D: para «reducir movimiento» o si el móvil no puede con el estadio. */
function Plano({ onFin }: { onFin: () => void }) {
  const [paso, setPaso] = useState(0);
  const textos = [arbitro.acabo, arbitro.oreja, arbitro.ocho];
  return (
    <div className="pitido-plano">
      <Marcador texto={['FIN', 'VAR', '+8'][paso]} />
      <p aria-live="polite">{textos[paso]}</p>
      <button
        type="button"
        className="btn btn-gold"
        onClick={() => {
          if (paso === 2) onFin();
          else {
            setPaso(paso + 1);
            if (paso === 1) burst({ x: 0.5, y: 0.4 });
          }
        }}
      >
        {['Sigue', '¿Y qué dicen?', 'Ver el calendario'][paso]}
      </button>
    </div>
  );
}

/** El árbitro a pantalla completa. Llama a `onFin` una sola vez, al acabar o al saltarlo. */
export function Anuncio({ onFin }: { onFin: () => void }) {
  const quieto = useReducedMotion();
  const [plano, setPlano] = useState(!!quieto);
  const [listo, setListo] = useState(false);
  const [texto, setTexto] = useState('');
  const [enVar, setEnVar] = useState(false);
  const [saltable, setSaltable] = useState(false);
  // el vídeo se descarga entero al empezar: cuando llega el VAR no puede pararse a cargar
  const [video, setVideo] = useState<string>(varRevision.video.src);
  useEffect(() => {
    let url = '';
    let vivo = true;
    fetch(varRevision.video.src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((b) => {
        if (!vivo) return;
        url = URL.createObjectURL(b);
        setVideo(url);
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);
  const mudo = useMudo();
  const reloj = useRef(0);
  const parado = useRef(true);
  const hecho = useRef(false);
  const fijado = useRef(false);
  const saltar = useRef<HTMLButtonElement>(null);

  const acabar = useCallback(() => {
    if (hecho.current) return;
    hecho.current = true;
    onFin();
  }, [onFin]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    for (const f of [varRevision.foto.src, varRevision.video.inicio, varRevision.video.final]) new Image().src = f;
    const s = window.setTimeout(() => setSaltable(true), 2500);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && acabar();
    window.addEventListener('keydown', onKey);
    // para revisar un instante concreto: __arbitro(8.5)
    if (isPreview) {
      (window as unknown as Record<string, unknown>).__arbitro = (t: number | null) => {
        parado.current = fijado.current = t !== null;
        if (t !== null) reloj.current = t;
      };
    }
    return () => {
      document.body.style.overflow = '';
      window.clearTimeout(s);
      window.removeEventListener('keydown', onKey);
    };
  }, [acabar]);

  // si en 9 s el estadio no se ha pintado, va la versión plana
  useEffect(() => {
    if (listo || plano) return;
    const s = window.setTimeout(() => setPlano(true), 9000);
    return () => window.clearTimeout(s);
  }, [listo, plano]);

  const onListo = useCallback(() => {
    setListo(true);
    parado.current = fijado.current;
  }, []);

  const onSuceso = useCallback(
    (t: number, antes: number) => {
      const pasa = (s: number) => antes < s && t >= s;
      SONIDOS.forEach(([s, f]) => pasa(s) && f());
      SUBTITULOS.forEach(([s, f]) => pasa(s) && setTexto(f));
      if (pasa(T.var)) {
        parado.current = true;
        setEnVar(true);
      }
      if (pasa(T.ocho)) grandFinale(2600);
      if (pasa(T.fin)) acabar();
    },
    [acabar],
  );

  const finVar = useCallback(() => {
    setEnVar(false);
    tecla();
    parado.current = false;
  }, []);

  return createPortal(
    <motion.div className="pitido" role="dialog" aria-modal="true" aria-label="El árbitro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
      {plano ? (
        <Plano onFin={acabar} />
      ) : (
        <>
          <div className="pitido-escena">
            <Red onFallo={() => setPlano(true)}>
              <Suspense fallback={null}>
                <Estadio reloj={reloj} parado={parado} onSuceso={onSuceso} onListo={onListo} />
              </Suspense>
            </Red>
          </div>
          <motion.div className="pitido-velo" animate={{ opacity: listo ? 0 : 1 }} transition={{ duration: 0.5 }} />
          <AnimatePresence>{enVar && <Var video={video} onFin={finVar} />}</AnimatePresence>
          <div className="pitido-subtitulo" aria-live="polite">
            <AnimatePresence mode="wait">
              {texto && (
                <motion.p key={texto} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  {texto}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
          <div className="pitido-mandos">
            <button type="button" className="icon-btn" onClick={() => setMudo(!mudo)} aria-label={mudo ? 'Activar el sonido' : 'Quitar el sonido'}>
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M4 10v4h4l5 4V6L8 10H4z" />
                {mudo ? <path d="M17 9.5l5 5M22 9.5l-5 5" /> : <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />}
              </svg>
            </button>
            {saltable && (
              <button ref={saltar} type="button" className="pitido-saltar" onClick={acabar}>
                Saltar
              </button>
            )}
          </div>
        </>
      )}
    </motion.div>,
    document.body,
  );
}
