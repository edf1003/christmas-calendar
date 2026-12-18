import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { paseoLondres } from '../content/experiencias';
import { LightPoints } from './londres/kit';
import { STOPS, type Stop } from './londres/stops';
import type { ExperienceProps } from './registry';

type Look = { yaw: number; pitch: number; gyroYaw: number; gyroPitch: number };
type Walk = { t0: number; dir: 1 | -1; phase: 'out' | 'in' } | null;

const MAX_YAW = 1.5;
const WALK_OUT = 0.7;
const WALK_IN = 1.9;

function textsFor(s: Stop) {
  const o = paseoLondres.paradas[s.id] ?? {};
  return { nombre: o.nombre ?? s.nombre, cuando: o.cuando ?? s.cuando, texto: o.texto ?? s.texto };
}

/* ─────────────── Cámara: mirar alrededor y caminar ─────────────── */

function CameraRig({ stop, look, walk, onWalkOut }: { stop: Stop; look: MutableRefObject<Look>; walk: MutableRefObject<Walk>; onWalkOut: () => void }) {
  const { camera } = useThree();
  const cur = useRef({ yaw: 0, pitch: 0 });
  const fired = useRef(false);
  useEffect(() => {
    cur.current = { yaw: 0, pitch: 0 };
  }, [stop]);
  useFrame((state) => {
    const L = look.current;
    const ty = THREE.MathUtils.clamp(L.yaw + L.gyroYaw, -MAX_YAW, MAX_YAW);
    const tp = THREE.MathUtils.clamp(L.pitch + L.gyroPitch, -0.35, 0.75);
    cur.current.yaw += (ty - cur.current.yaw) * 0.12;
    cur.current.pitch += (tp - cur.current.pitch) * 0.12;
    const t = state.clock.elapsedTime;
    // respiración y paso
    let fwd = 0, bob = Math.sin(t * 0.8) * 0.015;
    const w = walk.current;
    if (w) {
      const k = (performance.now() - w.t0) / 1000;
      if (w.phase === 'out') {
        const u = Math.min(1, k / WALK_OUT);
        fwd = u * u * 4 * w.dir;
        bob += Math.abs(Math.sin(k * 9)) * 0.05;
        if (u >= 1 && !fired.current) {
          fired.current = true;
          onWalkOut();
        }
      } else {
        const u = Math.min(1, k / WALK_IN);
        const e = 1 - Math.pow(1 - u, 3);
        fwd = -(1 - e) * 7 * w.dir;
        bob += Math.abs(Math.sin(k * 9)) * 0.05 * (1 - e);
        if (u >= 1) walk.current = null;
      }
    } else fired.current = false;
    const yaw = stop.yaw + cur.current.yaw;
    const [x, y, z] = stop.cam;
    const dirX = -Math.sin(stop.yaw), dirZ = -Math.cos(stop.yaw);
    camera.position.set(x + dirX * fwd, y + bob, z + dirZ * fwd);
    camera.rotation.set(0, 0, 0);
    camera.rotateY(yaw);
    camera.rotateX(stop.pitch + cur.current.pitch);
  });
  return null;
}

/** La lucecita escondida de cada parada. */
function Star({ stop, got }: { stop: Stop; got: boolean }) {
  const pts = useMemo(() => [...stop.star], [stop]);
  if (got) return null;
  return <LightPoints points={pts} size={1.2} intensity={5} color="#ffe08a" twinkle={0} />;
}

function Scene({ stop, look, walk, onWalkOut, got }: { stop: Stop; look: MutableRefObject<Look>; walk: MutableRefObject<Walk>; onWalkOut: () => void; got: boolean }) {
  const S = stop.Scene;
  return (
    <>
      <CameraRig stop={stop} look={look} walk={walk} onWalkOut={onWalkOut} />
      <S />
      <Star stop={stop} got={got} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.72} luminanceSmoothing={0.25} radius={0.75} />
        <Vignette darkness={0.6} offset={0.22} />
        <Noise opacity={0.06} blendFunction={BlendFunction.OVERLAY} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </>
  );
}

/* ─────────────── Paseo a pantalla completa ─────────────── */

function Paseo({ onClose }: { onClose: () => void }) {
  const [idx, setIdx] = useState(0);
  const [started, setStarted] = useState(false);
  const [fade, setFade] = useState(true);
  const [ended, setEnded] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState('');
  const [hint, setHint] = useState('');
  const [card, setCard] = useState(false);
  const look = useRef<Look>({ yaw: 0, pitch: 0, gyroYaw: 0, gyroPitch: 0 });
  const walk = useRef<Walk>(null);
  const pending = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const camRef = useRef<THREE.Camera | null>(null);
  const sizeRef = useRef({ w: 1, h: 1 });
  const stop = STOPS[idx];
  const tx = textsFor(stop);

  // pantalla completa de verdad donde el navegador lo permite (Android, escritorio)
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
    return () => {
      document.body.style.overflow = prev;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setFade(false), 400);
    return () => clearTimeout(t);
  }, []);

  /* giroscopio: girar el móvil para mirar */
  const gyroBase = useRef<{ a: number; b: number } | null>(null);
  const onOrient = useCallback((e: DeviceOrientationEvent) => {
    if (e.alpha == null || e.beta == null) return;
    if (!gyroBase.current) gyroBase.current = { a: e.alpha, b: e.beta };
    let da = e.alpha - gyroBase.current.a;
    if (da > 180) da -= 360;
    if (da < -180) da += 360;
    look.current.gyroYaw = THREE.MathUtils.degToRad(da) * 0.9;
    look.current.gyroPitch = THREE.MathUtils.degToRad(e.beta - gyroBase.current.b) * 0.7;
  }, []);
  useEffect(() => () => window.removeEventListener('deviceorientation', onOrient), [onOrient]);

  const start = async () => {
    try {
      const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
      if (typeof DOE.requestPermission === 'function') {
        if ((await DOE.requestPermission()) === 'granted') window.addEventListener('deviceorientation', onOrient);
      } else window.addEventListener('deviceorientation', onOrient);
    } catch {
      /* sin giroscopio: se mira arrastrando */
    }
    setStarted(true);
    arrive(0);
  };

  const arrive = (i: number) => {
    setCard(true);
    setShowPhoto(false);
    if (STOPS[i].photo) setTimeout(() => setShowPhoto(true), 2200);
    if (i === 0) flashHint('Arrastra o mueve el móvil para mirar alrededor', 3600);
    if (i === 1) flashHint('Desliza hacia arriba para seguir andando', 3000);
  };

  const hintTimer = useRef(0);
  const flashHint = (t: string, ms: number) => {
    setHint(t);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(''), ms);
  };

  const go = (dir: 1 | -1) => {
    if (walk.current || !started) return;
    const n = idx + dir;
    if (n < 0) return;
    if (n >= STOPS.length) {
      setCard(false);
      setShowPhoto(false);
      setEnded(true);
      return;
    }
    setCard(false);
    setShowPhoto(false);
    pending.current = n;
    walk.current = { t0: performance.now(), dir, phase: 'out' };
    setFade(true);
  };

  const onWalkOut = useCallback(() => {
    const n = pending.current;
    if (n == null) return;
    pending.current = null;
    look.current.yaw = 0;
    look.current.pitch = 0;
    gyroBase.current = null;
    setIdx(n);
    // da tiempo a montar la escena nueva bajo el fundido
    setTimeout(() => {
      walk.current = { t0: performance.now(), dir: 1, phase: 'in' };
      setFade(false);
      arrive(n);
    }, 350);
  }, []);

  /* gestos: arrastrar para mirar, deslizar hacia arriba para andar, tocar la lucecita */
  const drag = useRef<{ x: number; y: number; t: number; yaw: number; pitch: number; moved: boolean } | null>(null);
  const onDown = (e: RPointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: look.current.yaw, pitch: look.current.pitch, moved: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) d.moved = true;
    const k = 2.4 / sizeRef.current.w;
    look.current.yaw = THREE.MathUtils.clamp(d.yaw + dx * k, -MAX_YAW, MAX_YAW);
    if (Math.abs(dy) < 80) look.current.pitch = THREE.MathUtils.clamp(d.pitch + dy * k * 0.6, -0.35, 0.7);
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = performance.now() - d.t;
    if (!d.moved) return tap(e.clientX, e.clientY);
    if (dt < 700 && dy < -70 && Math.abs(dy) > Math.abs(dx) * 1.3) {
      look.current.pitch = d.pitch;
      go(1);
    } else if (dt < 700 && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.3) {
      look.current.pitch = d.pitch;
      go(-1);
    }
  };
  const tap = (x: number, y: number) => {
    if (showPhoto) {
      setShowPhoto(false);
      return;
    }
    const cam = camRef.current;
    if (!cam || found.has(stop.id)) return;
    const v = new THREE.Vector3(...stop.star).project(cam);
    if (v.z > 1) return;
    const sx = ((v.x + 1) / 2) * sizeRef.current.w, sy = ((1 - v.y) / 2) * sizeRef.current.h;
    if (Math.hypot(sx - x, sy - y) < 56) {
      const nf = new Set(found);
      nf.add(stop.id);
      setFound(nf);
      setToast(`Lucecita encontrada · ${nf.size} de ${STOPS.length}`);
      navigator.vibrate?.(30);
      setTimeout(() => setToast(''), 2200);
    }
  };

  const restart = () => {
    setEnded(false);
    setFound(new Set());
    setFade(true);
    setTimeout(() => {
      setIdx(0);
      look.current = { yaw: 0, pitch: 0, gyroYaw: 0, gyroPitch: 0 };
      walk.current = { t0: performance.now(), dir: 1, phase: 'in' };
      setFade(false);
      arrive(0);
    }, 500);
  };

  const final = paseoLondres.final;
  return (
    <div className="paseo" ref={root}>
      <div className="paseo-canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => (drag.current = null)}>
        <Canvas
          flat
          dpr={[1, 1.5]}
          gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
          camera={{ fov: 62, near: 0.1, far: 1200, position: [0, 1.7, 0] }}
          onCreated={(s) => {
            camRef.current = s.camera;
            sizeRef.current = { w: s.size.width, h: s.size.height };
          }}
        >
          <SizeTracker sizeRef={sizeRef} />
          <Suspense fallback={null}>
            <Scene key={stop.id} stop={stop} look={look} walk={walk} onWalkOut={onWalkOut} got={found.has(stop.id)} />
          </Suspense>
        </Canvas>
      </div>

      <div className={`paseo-fade${fade ? ' is-on' : ''}`} />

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
        {STOPS.map((s, i) => (
          <i key={s.id} className={i <= idx ? 'on' : ''} />
        ))}
      </div>

      {hint && <div className="paseo-hint">{hint}</div>}
      {toast && <div className="paseo-toast">{toast}</div>}

      {stop.photo && (
        <button type="button" className={`paseo-photo${showPhoto ? ' is-on' : ''}`} onClick={() => setShowPhoto(false)}>
          <img src={stop.photo} alt="" />
          <span>{stop.photoCap}</span>
        </button>
      )}

      <div className={`paseo-card${card && started && !ended ? '' : ' is-off'}`}>
        <p>{tx.texto}</p>
        <div className="paseo-row">
          <span>
            ★ {found.size} de {STOPS.length} lucecitas
          </span>
          <button type="button" className="paseo-go" onClick={() => go(1)}>
            {idx === STOPS.length - 1 ? 'Terminar el paseo' : 'Seguir andando ↑'}
          </button>
        </div>
      </div>

      {!started && (
        <div className="paseo-intro">
          <div>
            <h2>{paseoLondres.titulo}</h2>
            <p>{paseoLondres.intro}</p>
            <button type="button" className="paseo-go" onClick={start}>
              Empezar el paseo
            </button>
            <small>En cada sitio hay una lucecita escondida. Búscala.</small>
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
              <button type="button" className="paseo-go" onClick={restart}>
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

function SizeTracker({ sizeRef }: { sizeRef: MutableRefObject<{ w: number; h: number }> }) {
  const { size } = useThree();
  useEffect(() => {
    sizeRef.current = { w: size.width, h: size.height };
  }, [size, sizeRef]);
  return null;
}

/* ─────────────── En la puerta: portada y botón ─────────────── */

/** Día 20: paseo en 3D por las luces y monumentos de Londres, a pantalla completa. */
export default function PaseoLondres(_: ExperienceProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="paseo-poster">
      <img src="/media/20-oxford-street.jpg" alt="" />
      <div className="paseo-poster-text">
        <small>Diez paradas · viernes y sábado</small>
        <b>{paseoLondres.titulo}</b>
        <button type="button" className="paseo-go" onClick={() => setOpen(true)}>
          Empezar el paseo
        </button>
      </div>
      {open && createPortal(<Paseo onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}
