import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { paseoLondres } from '../content/experiencias';
import { PhotoWalk } from './londres/PhotoWalk';
import { PARADAS, type Parada } from './londres/paradas';
import type { ExperienceProps } from './registry';

function textos(p: Parada) {
  const o = paseoLondres.paradas[p.id] ?? {};
  return { nombre: o.nombre ?? p.nombre, cuando: o.cuando ?? p.cuando, texto: o.texto ?? p.texto };
}

/* ─────────────── Paseo a pantalla completa ─────────────── */

function Paseo({ onClose }: { onClose: () => void }) {
  const [idx, setIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [hint, setHint] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const walk = useRef<PhotoWalk | null>(null);
  const parada = PARADAS[idx];
  const tx = textos(parada);

  useEffect(() => {
    const el = root.current as (HTMLDivElement & { webkitRequestFullscreen?: () => unknown }) | null;
    const req = (el?.requestFullscreen ?? el?.webkitRequestFullscreen) as ((this: Element) => unknown) | undefined;
    try {
      const p = (el && req ? req.call(el) : undefined) as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      /* iPhone: la capa ya ocupa toda la pantalla */
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const w = new PhotoWalk(canvas.current!);
    walk.current = w;
    void w.show(PARADAS[0].foto);
    PARADAS.slice(1, 3).forEach((p) => void w.load(p.foto.src).catch(() => {}));
    const onResize = () => w.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      w.dispose();
      document.body.style.overflow = prev;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const hintTimer = useRef(0);
  const flashHint = (t: string, ms: number) => {
    setHint(t);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(''), ms);
  };

  const arrive = (i: number) => {
    setCard(true);
    setShowPhoto(false);
    if (PARADAS[i].nuestra) window.setTimeout(() => setShowPhoto(true), 1800);
    if (i === 0) flashHint('Arrastra para mirar alrededor', 3200);
    if (i === 1) flashHint('Desliza hacia arriba para seguir andando', 3000);
    PARADAS.slice(i + 1, i + 3).forEach((p) => void walk.current?.load(p.foto.src).catch(() => {}));
  };

  const start = () => {
    setStarted(true);
    arrive(0);
  };

  const go = async (dir: 1 | -1) => {
    const w = walk.current;
    if (!w || busy || !started) return;
    const n = idx + dir;
    if (n < 0) return;
    setCard(false);
    setShowPhoto(false);
    if (n >= PARADAS.length) {
      setEnded(true);
      return;
    }
    setBusy(true);
    const p = PARADAS[n];
    await w.walkTo(p.foto, dir);
    setIdx(n);
    setBusy(false);
    arrive(n);
  };

  /* gestos: arrastrar para mirar, deslizar hacia arriba para andar */
  const drag = useRef<{ x: number; y: number; lx: number; ly: number; t: number; lt: number; moved: boolean } | null>(null);
  const onDown = (e: RPointerEvent) => {
    const now = performance.now();
    drag.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: now, lt: now, moved: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
    walk.current?.fling(0, 0);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.lx, dy = e.clientY - d.ly;
    if (Math.abs(e.clientX - d.x) > 6 || Math.abs(e.clientY - d.y) > 6) d.moved = true;
    walk.current?.drag(dx, Math.abs(e.clientY - d.y) < 90 ? dy * 0.5 : 0);
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.lt = performance.now();
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = performance.now() - d.t;
    if (!d.moved) {
      if (showPhoto) setShowPhoto(false);
      return;
    }
    if (dt < 700 && dy < -70 && Math.abs(dy) > Math.abs(dx) * 1.3) void go(1);
    else if (dt < 700 && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.3) void go(-1);
    else {
      const k = Math.max(1, performance.now() - d.lt);
      walk.current?.fling(((e.clientX - d.lx) / k) * 8, 0);
    }
  };

  const restart = async () => {
    setEnded(false);
    setBusy(true);
    const p = PARADAS[0];
    await walk.current?.walkTo(p.foto, -1);
    setIdx(0);
    setBusy(false);
    arrive(0);
  };

  const final = paseoLondres.final;
  return (
    <div className="paseo" ref={root}>
      <canvas
        ref={canvas}
        className="paseo-canvas"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      />

      <div className="paseo-top">
        <div className="paseo-where">
          <small>{tx.cuando}</small>
          <b>{tx.nombre}</b>
        </div>
        <button type="button" className="paseo-btn" onClick={onClose} aria-label="Salir del paseo">
          ✕
        </button>
      </div>
      <div className="paseo-route">
        {PARADAS.map((p, i) => (
          <i key={p.id} className={i <= idx ? 'on' : ''} />
        ))}
      </div>

      {hint && <div className="paseo-hint">{hint}</div>}

      {parada.nuestra && (
        <button type="button" className={`paseo-photo${showPhoto ? ' is-on' : ''}`} onClick={() => setShowPhoto(false)}>
          <img src={parada.nuestra.src} alt="" />
          <span>{parada.nuestra.pie}</span>
        </button>
      )}

      <div className={`paseo-card${card && started && !ended ? '' : ' is-off'}`}>
        <p>{tx.texto}</p>
        <div className="paseo-row">
          <span>
            {idx + 1} de {PARADAS.length}
          </span>
          <button type="button" className="paseo-go" onClick={() => void go(1)} disabled={busy}>
            {idx === PARADAS.length - 1 ? 'Terminar el paseo' : 'Seguir andando ↑'}
          </button>
        </div>
        <a className="paseo-credit" href={parada.foto.pagina} target="_blank" rel="noopener noreferrer">
          Foto: {parada.foto.autor} · {parada.foto.licencia} · Wikimedia Commons
        </a>
      </div>

      {!started && (
        <div className="paseo-intro">
          <div>
            <h2>{paseoLondres.titulo}</h2>
            <p>{paseoLondres.intro}</p>
            <button type="button" className="paseo-go" onClick={start}>
              Empezar el paseo
            </button>
          </div>
        </div>
      )}

      {ended && (
        <div className="paseo-intro paseo-end">
          <div>
            {final.foto && (
              <div className="paseo-polaroid">
                <img src={final.foto} alt="" />
                <span>{final.pie}</span>
              </div>
            )}
            <h2>{final.titulo}</h2>
            <p>{final.texto}</p>
            <div className="paseo-end-row">
              <button type="button" className="paseo-go" onClick={() => void restart()}>
                Volver a pasear
              </button>
              <button type="button" className="paseo-go ghost" onClick={onClose}>
                Salir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────── En la puerta: portada y botón ─────────────── */

/** Día 20: paseo por Londres con fotos reales, a pantalla completa. */
export default function PaseoLondres(_: ExperienceProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="paseo-poster">
      <img src="/media/20-oxford-street.jpg" alt="" />
      <div className="paseo-poster-text">
        <small>{PARADAS.length} paradas · viernes y sábado</small>
        <b>{paseoLondres.titulo}</b>
        <button type="button" className="paseo-go" onClick={() => setOpen(true)}>
          Empezar el paseo
        </button>
      </div>
      {open && createPortal(<Paseo onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}
