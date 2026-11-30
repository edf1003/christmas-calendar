import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { DoorSize } from '../content/types';
import { heartShape } from './gift3d/geometry';
import { buildBowGeometry, buildBoxGeometry, buildShellGeometry, derived, giftSpec } from './gift3d/parametric';
import { makeShattering, shardGeometry } from './gift3d/shatter';
import { Sparks } from './gift3d/Sparks';
import { makeGiftTag, makePaperGrain, makePatternPaper, type PaperPattern } from './gift3d/textures';

/**
 * Regalo 3D de cada día (ver docs/regalos-3d.md).
 * Despega de la casilla con su forma y color, flota al centro y espera.
 * Cada toque lo sacude; al tercero se abre con uno de cinco estilos.
 * `onReveal` avisa del instante en que se ve el interior.
 */

export type OpenStyle = 'lid' | 'tear' | 'spin' | 'hearts' | 'pop';

const CYCLE: OpenStyle[] = ['lid', 'tear', 'spin', 'hearts', 'pop'];
/** Estilo de cada día: nunca se repite dos días seguidos; el 24 explota a lo grande. */
export const styleForDay = (day: number): OpenStyle => (day === 24 ? 'pop' : CYCLE[(day - 1) % CYCLE.length]);

const PATTERNS: PaperPattern[] = ['hearts', 'dots', 'stripes', 'stars', 'snow'];
const RIBBONS = ['#d6ad57', '#e3a5ad', '#efe4d0'];

/** Cámara fija mirando al frente: así la casilla se puede mapear a mundo con exactitud. */
export const CAM_Z = 6;
export const CAM_FOV = 30;
const VIS_H = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(CAM_FOV / 2));

/** Momentos clave de la coreografía (s). */
const FLY_END = 0.75;
const OPEN_AT = 1.4;
const REVEAL_AT: Record<OpenStyle, number> = { lid: 0.3, spin: 0.42, hearts: 0.4, tear: 0.85, pop: 0.6 };
/** Desde el revelado hasta que la cámara se zambulle en la caja (deja ver cada apertura). */
const DIVE_DELAY: Record<OpenStyle, number> = { lid: 0.55, spin: 0.7, hearts: 0.95, tear: 0.5, pop: 0.75 };
const DIVE_DUR = 1.1;
/** Vuelta: salir de la caja y volver a la casilla. */
const LEAVE_OUT = 0.9;
const LEAVE_BACK: [number, number] = [0.8, 1.6];

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const inCubic = (x: number) => x * x * x;
const outBack = (x: number, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

/**
 * Color de la casilla → papel (se lee bien en 3D, mismo tono) y terciopelo del interior
 * (oscuro, para que el contenido del día se lea encima).
 */
export function giftColors(tileColor: string, day: number) {
  const c = new THREE.Color();
  const transparent = /rgba\([^)]*,\s*0\)/.test(tileColor) || tileColor === 'transparent' || !tileColor;
  c.setStyle(transparent || day === 24 ? '#5a2a3a' : tileColor, THREE.SRGBColorSpace);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl, THREE.SRGBColorSpace);
  const mk = (sat: number, l: number) => new THREE.Color().setHSL(hsl.h, sat, l, THREE.SRGBColorSpace);
  const hex = (x: THREE.Color) => '#' + x.getHexString(THREE.SRGBColorSpace);
  return {
    paper: hex(mk(Math.min(0.85, hsl.s * 1.35 + 0.05), Math.max(0.3, hsl.l))),
    velvet: hex(mk(Math.min(0.6, hsl.s * 1.1 + 0.05), 0.13)),
    velvetLight: hex(mk(Math.min(0.6, hsl.s * 1.1 + 0.08), 0.22)),
  };
}

export type TileRect = { x: number; y: number; width: number; height: number };

type Props = {
  day: number;
  size: DoorSize;
  tileColor: string;
  rect: TileRect;
  /** 'new' = primera vez (se abre con su estilo); 'reopen' = ya abierto, entra directo. */
  mode: 'new' | 'reopen';
  /** Toques dados mientras espera. Cada uno sacude la caja; el tercero la abre. */
  taps: number;
  /** Ya se puede abrir: tercer toque, o reapertura (entra directo). */
  armed: boolean;
  /** Al cerrar el contenido: salir de la caja y volver a la casilla. */
  leaving: boolean;
  onReveal: (style: OpenStyle) => void;
  /** La cámara ya está dentro: el fondo de la caja ocupa toda la pantalla. */
  onInside: () => void;
  /** El regalo ha vuelto a su casilla. */
  onLeft: () => void;
};

export function DayGiftScene(props: Props) {
  return (
    <>
      <hemisphereLight args={['#fff1dc', '#6a4058', 0.85]} />
      <directionalLight position={[3, 4, 5]} intensity={1.9} color="#fff4e6" />
      <directionalLight position={[-3, 2.2, -3]} intensity={1.1} color="#ffcf9e" />
      <pointLight position={[2, -0.5, 3]} intensity={1} color="#ffd9e2" />
      <Environment resolution={128} frames={1} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2.4} color="#fff3e0" position={[0, 4, 3]} scale={[6, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#ffd6a8" position={[-4, 1.5, -1]} scale={[3, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#f7c0cf" position={[4, 1, 1.5]} scale={[3, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={3} color="#ffffff" position={[1.5, 3, 4]} scale={1} target={[0, 0, 0]} />
      </Environment>
      <DayGiftDirector {...props} />
    </>
  );
}

function DayGiftDirector({ day, size, tileColor, rect, mode, taps, armed, leaving, onReveal, onInside, onLeft }: Props) {
  const style = styleForDay(day);
  const reopen = mode === 'reopen';
  const wrapped = style === 'tear' || style === 'pop';

  const assets = useMemo(() => {
    const spec = giftSpec(size);
    const dd = derived(spec);
    const box = buildBoxGeometry(spec);
    const bow = buildBowGeometry();
    const shellSet = wrapped ? buildShellGeometry(spec) : null;
    const center = new THREE.Vector3(0, dd.top / 2, 0);
    const shards = shellSet
      ? shardGeometry(shellSet.shell, {
          pieces: Math.round(34 + (spec.W * spec.D + spec.H) * 22),
          seed: day * 31 + 7,
          center,
          mode: style === 'tear' ? 'tear' : 'pop',
          height: dd.top,
          power: style === 'pop' ? 1.5 : 1,
        })
      : null;

    const colors = giftColors(tileColor, day);
    const paperTex = makePatternPaper(colors.paper, day === 24 ? 'stripes' : PATTERNS[day % PATTERNS.length], day);
    const grain = makePaperGrain(day);
    const tagTex = makeGiftTag(day);
    const ribbonColor = day === 24 ? RIBBONS[0] : RIBBONS[day % RIBBONS.length];

    const paper = new THREE.MeshPhysicalMaterial({
      map: paperTex,
      roughness: 0.46,
      clearcoat: 0.3,
      clearcoatRoughness: 0.45,
      bumpMap: grain,
      bumpScale: 0.12,
      vertexColors: true,
    });
    const shellMat = new THREE.MeshStandardMaterial({
      map: paperTex,
      roughness: 0.5,
      bumpMap: grain,
      bumpScale: 0.12,
      side: THREE.DoubleSide,
    });
    const uT = makeShattering(shellMat);
    const mats = {
      paper,
      shell: shellMat,
      // caja de cartón dorado que aparece bajo el envoltorio roto
      kraft: new THREE.MeshPhysicalMaterial({
        color: '#c99d52',
        roughness: 0.38,
        metalness: 0.45,
        clearcoat: 0.4,
        bumpMap: grain,
        bumpScale: 0.6,
        vertexColors: true,
      }),
      // interior de terciopelo: es el "fondo infinito" en el que se entra
      lining: new THREE.MeshPhysicalMaterial({
        color: colors.velvetLight,
        roughness: 0.95,
        sheen: 1,
        sheenColor: new THREE.Color(colors.velvetLight).offsetHSL(0, 0, 0.25),
        sheenRoughness: 0.6,
        vertexColors: true,
      }),
      ribbon: new THREE.MeshPhysicalMaterial({
        color: ribbonColor,
        roughness: 0.3,
        metalness: 0.45,
        sheen: 1,
        sheenColor: new THREE.Color('#fff0c2'),
        sheenRoughness: 0.35,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
        side: THREE.DoubleSide,
      }),
      tag: new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.8, alphaTest: 0.5, side: THREE.DoubleSide }),
      glow: new THREE.MeshBasicMaterial({
        color: '#ffd98a',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      heart: new THREE.MeshPhysicalMaterial({ color: '#e0475f', roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 }),
    };

    const heart = new THREE.ExtrudeGeometry(heartShape(0.16), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    });
    heart.center();
    const glowGeo = new THREE.PlaneGeometry(spec.W - 2 * spec.T, spec.D - 2 * spec.T);
    glowGeo.rotateX(-Math.PI / 2);
    const tagGeo = new THREE.PlaneGeometry(0.26, 0.1625);

    const geometries: THREE.BufferGeometry[] = [...Object.values(box), ...bow, heart, glowGeo, tagGeo];
    if (shellSet) geometries.push(shellSet.shell, shellSet.bandX, shellSet.bandZ);
    if (shards) geometries.push(shards);

    return { spec, dd, box, bow, shellSet, shards, mats, uT, heart, glowGeo, tagGeo, geometries, textures: [paperTex, grain, tagTex] };
  }, [day, size, tileColor, style, wrapped]);

  const { spec, dd, box, bow, shellSet, shards, mats, uT } = assets;
  const sparks = useMemo(() => new Sparks(320), []);

  useEffect(
    () => () => {
      assets.geometries.forEach((g) => g.dispose());
      assets.textures.forEach((t) => t.dispose());
      Object.values(assets.mats).forEach((m) => m.dispose());
      sparks.dispose();
    },
    [assets, sparks],
  );

  const pivot = useRef<THREE.Group>(null!);
  const bodyGroup = useRef<THREE.Group>(null!);
  const lidHinge = useRef<THREE.Group>(null!);
  const lidBow = useRef<THREE.Group>(null!);
  const lidSpin = useRef<THREE.Group>(null!);
  const wrapGroup = useRef<THREE.Group>(null!);
  const wrapDecor = useRef<THREE.Group>(null!);
  const innerLight = useRef<THREE.PointLight>(null!);
  const glow = useRef<THREE.Mesh>(null!);
  const hearts = useRef<THREE.InstancedMesh>(null!);
  const tag = useRef<THREE.Group>(null!);

  const state = useRef({ t0: -1, revealed: false, spiral: 0, inside: false, leave0: -1, left: false, shake0: -1, seenTaps: 0, open0: -1 });
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3() }), []);

  const heartSeeds = useMemo(() => {
    let s = day * 13 + 1;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    return Array.from({ length: 14 }, () => ({
      x: (r() - 0.5) * (spec.W - 0.3),
      z: (r() - 0.5) * (spec.D - 0.3),
      delay: r() * 0.7,
      rise: 1.6 + r() * 1.2,
      sway: (r() - 0.5) * 1.2,
      spin: (r() - 0.5) * 6,
      scale: 0.7 + r() * 0.6,
    }));
  }, [day, spec.W, spec.D]);

  // la etiqueta va en la tapa, delante del lazo, girada para leerse
  const tagPos: [number, number, number] = [Math.min(0.3, spec.W / 2 - 0.2), 0, Math.min(0.26, spec.D / 2 - 0.08)];

  useFrame((st, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const now = st.clock.elapsedTime;
    const S = state.current;
    if (S.t0 < 0) S.t0 = now;
    const flown = now - S.t0;
    // Hasta el tercer toque el tiempo se queda en el aterrizaje. Al armarse, salta al inicio de la apertura.
    let t: number;
    if (reopen) {
      t = flown;
    } else if (!armed) {
      t = Math.min(flown, FLY_END);
    } else {
      if (S.open0 < 0) S.open0 = now;
      const openStart = Math.max(S.open0, S.t0 + FLY_END);
      t = flown < FLY_END ? flown : OPEN_AT + (now - openStart);
    }
    const s = t - OPEN_AT;
    if (!reopen && taps > S.seenTaps) {
      S.seenTaps = taps;
      if (!armed) S.shake0 = now;
    }

    /* ── despegue: de la casilla al centro ── */
    const ppu = st.size.height / VIS_H;
    const visW = st.size.width / ppu;
    const startX = (rect.x + rect.width / 2 - st.size.width / 2) / ppu;
    const startY = -(rect.y + rect.height / 2 - st.size.height / 2) / ppu;
    const s0 = rect.width / ppu / dd.outerW;
    // caja abierta vista desde arriba, encajada en la casilla
    const sTile = Math.min(rect.width / ppu / dd.outerW, rect.height / ppu / dd.outerD);
    const s1 = Math.min(
      (0.62 * visW) / Math.hypot(dd.outerW, dd.outerD),
      (0.44 * VIS_H) / (dd.top + dd.outerD * 0.45 + 0.15),
      1.25,
    );

    const fly = seg(t, 0, FLY_END);
    const fe = outCubic(fly);
    const waiting = !reopen && !armed && fly >= 1;
    const bobT = waiting ? now : t;
    const p = pivot.current;
    p.position.set(
      THREE.MathUtils.lerp(startX, 0, fe),
      THREE.MathUtils.lerp(startY, -0.05, fe) + (fly >= 1 ? Math.sin(bobT * 2.1) * 0.025 : 0),
      Math.sin(Math.PI * fe) * 1.1,
    );
    const sc = THREE.MathUtils.lerp(reopen ? sTile : s0, s1, outBack(fly, 1.3));
    const re = inOutCubic(fly);
    const rx = THREE.MathUtils.lerp(reopen ? Math.PI / 2 : 0, 0.38, re);
    const ry = -0.5 * re + (fly >= 1 ? Math.sin(bobT * 0.9) * 0.06 : 0);
    let rz = 0;
    let sqY = 1;
    let sqXZ = 1;

    /* ── estado por defecto de las piezas ── */
    const lh = lidHinge.current;
    lh.position.set(0, dd.lidY, -dd.outerD / 2);
    lh.rotation.set(0, 0, 0);
    lh.visible = !reopen;
    lidSpin.current.rotation.set(0, 0, 0);
    lidBow.current.rotation.set(0, 0, 0);
    lidBow.current.scale.setScalar(1);
    bodyGroup.current.scale.set(1, 1, 1);
    bodyGroup.current.visible = true;
    let glowK = reopen ? 0.7 : 0;
    let wrapScale = 1;

    const reveal = () => {
      if (S.revealed) return;
      S.revealed = true;
      p.localToWorld(tmp.v.set(0, spec.H, 0));
      sparks.emit(tmp.v, style === 'pop' ? 140 : 90, {
        radius: [(spec.W * sc) / 2, 0.05, (spec.D * sc) / 2],
        speed: style === 'pop' ? 1.2 : 0.35,
        up: 0.9,
        life: [1, 2.2],
        size: [0.03, 0.08],
      });
      onReveal(style);
    };

    if (s > 0 && !reopen) {
      if (style === 'lid') {
        sqY *= 1 - 0.06 * Math.sin(seg(s, 0, 0.2) * Math.PI);
        const f = seg(s, 0.15, 1.15);
        const e = outCubic(f);
        lh.position.y += e * 2.4;
        lh.position.z -= e * 1.2;
        lh.position.x += e * 0.6;
        lh.rotation.set(-2.4 * e, 0.6 * e, 0.7 * e);
        lh.visible = f < 1;
        glowK = seg(s, 0.2, 0.6);
      } else if (style === 'spin') {
        const u = seg(s, 0, 0.45);
        lidBow.current.rotation.y = 9 * inCubic(u);
        lidBow.current.scale.setScalar(1 - inCubic(u));
        const f = seg(s, 0.28, 1.3);
        lh.position.y += inOutCubic(f) * 2.8;
        lidSpin.current.rotation.y = Math.PI * 4 * outCubic(f); // gira sobre su centro, como una peonza
        lidSpin.current.rotation.x = 0.25 * Math.sin(f * Math.PI);
        lh.visible = f < 1;
        glowK = seg(s, 0.3, 0.7);
        if (s > 0.3 && s < 1.3) {
          S.spiral += dt * 60;
          const n = Math.floor(S.spiral);
          S.spiral -= n;
          for (let i = 0; i < n; i++) {
            const a = (s + i * 0.01) * 16;
            p.localToWorld(tmp.v.set(Math.cos(a) * spec.W * 0.35, spec.H, Math.sin(a) * spec.D * 0.35));
            sparks.emit(tmp.v, 1, { radius: [0.01, 0.01, 0.01], speed: 0.05, up: 1.1, life: [0.8, 1.3], size: [0.025, 0.05] });
          }
        }
      } else if (style === 'hearts') {
        const f = seg(s, 0, 0.7);
        lh.rotation.x = -1.95 * outBack(f, 1.6);
        glowK = seg(s, 0.15, 0.5);
      } else if (style === 'tear') {
        // el lazo, las cintas y la etiqueta saltan; luego el papel se rasga de arriba abajo
        const pop = seg(s, 0, 0.3);
        wrapScale = 1 - inCubic(pop);
        uT.value = 1.25 * seg(s, 0.1, 1.2);
        const f = seg(s, 0.72, 1.55);
        const e = outCubic(f);
        lh.position.y += e * 2.2;
        lh.position.z -= e * 1.1;
        lh.rotation.set(-2.2 * e, -0.5 * e, -0.6 * e);
        lh.visible = f < 1;
        glowK = seg(s, 0.8, 1.1);
      } else if (style === 'pop') {
        // se hincha temblando, revienta el papel y debajo queda la caja dorada, que pierde la tapa
        const inflate = seg(s, 0, 0.6);
        const jit = s < 0.6 ? Math.sin(t * 70) * 0.025 * inflate : 0;
        const k = s < 0.6 ? 1 + 0.2 * inCubic(inflate) : 1 + 0.2 * (1 - outBack(seg(s, 0.6, 0.9), 2.5));
        bodyGroup.current.scale.set(k + jit, k - jit, k + jit);
        if (s < 0.6) rz += Math.sin(t * 55) * 0.05 * inflate;
        if (s > 0.6) wrapScale = 0;
        uT.value = s > 0.6 ? 1.3 * seg(s, 0.6, 1.4) : 0;
        const f = seg(s, 0.62, 1.35);
        const e = outCubic(f);
        lh.position.y += e * 2.6;
        lh.position.z -= e * 1.3;
        lh.rotation.set(-2.6 * e, 0.8 * e, 0.5 * e);
        lh.visible = f < 1;
        glowK = seg(s, 0.65, 1.0);
      }
      if (s >= REVEAL_AT[style]) reveal();
    } else {
      uT.value = 0;
    }

    /* ── cada toque sacude la caja, como el regalo de bienvenida ── */
    if (!reopen && !armed && S.shake0 >= 0) {
      const shakeT = now - S.shake0;
      const k = (1 - clamp01(shakeT / 0.48)) * (0.6 + 0.2 * Math.min(2, taps));
      if (k > 0) {
        const hop = Math.abs(Math.sin((shakeT * Math.PI) / 0.16)) * k;
        rz += Math.sin(shakeT * 38) * 0.1 * k;
        sqY -= 0.07 * hop;
        sqXZ += 0.035 * hop;
        lh.position.y += hop * 0.03;
        lidBow.current.rotation.z = Math.sin(shakeT * 50) * 0.12 * k;
      }
    }

    // en los estilos envueltos, la caja de dentro solo asoma cuando se rompe el papel
    if (wrapped) {
      wrapGroup.current.visible = !reopen && !(style === 'pop' && uT.value >= 1.29) && !(style === 'tear' && uT.value >= 1.24);
      wrapDecor.current.scale.setScalar(Math.max(0.0001, wrapScale));
      wrapDecor.current.position.y = (1 - wrapScale) * 0.4;
      wrapDecor.current.visible = wrapScale > 0.001;
      if (style === 'pop') wrapGroup.current.scale.copy(bodyGroup.current.scale); // el envoltorio se hincha con la caja
    }

    p.scale.set(sc * sqXZ, sc * sqY, sc * sqXZ);
    p.rotation.set(rx, ry, rz);

    /* ── zambullida en la caja y vuelta a la casilla ── */
    const diveAt = reopen ? FLY_END + 0.1 : OPEN_AT + REVEAL_AT[style] + DIVE_DELAY[style];
    let dive = 0;
    let back = 0;
    if (leaving) {
      if (S.leave0 < 0) S.leave0 = now;
      const tl = now - S.leave0;
      dive = 1 - inOutCubic(seg(tl, 0, LEAVE_OUT));
      back = inOutCubic(seg(tl, LEAVE_BACK[0], LEAVE_BACK[1]));
      if (tl > LEAVE_BACK[1] + 0.05 && !S.left) {
        S.left = true;
        onLeft();
      }
    } else {
      dive = inOutCubic(seg(t, diveAt, diveAt + DIVE_DUR));
      if (dive > 0.88 && !S.inside) {
        S.inside = true;
        onInside();
      }
    }
    if (dive > 0 || leaving) {
      // tan grande que el borde pasa por detrás de la cámara y solo queda el fondo de terciopelo
      const K = (1.7 * CAM_Z) / Math.max(0.08, spec.H - dd.top / 2);
      p.position.set(0, -0.05 * (1 - dive), 0);
      p.rotation.set(THREE.MathUtils.lerp(0.38, Math.PI / 2, dive), THREE.MathUtils.lerp(-0.5, 0, dive), 0);
      p.scale.setScalar(s1 * Math.pow(K / s1, dive));
      if (back > 0) {
        p.position.set(
          THREE.MathUtils.lerp(0, startX, back),
          THREE.MathUtils.lerp(-0.05, startY, back),
          Math.sin(Math.PI * back) * 0.9,
        );
        p.rotation.set(THREE.MathUtils.lerp(0.38, Math.PI / 2, back), THREE.MathUtils.lerp(-0.5, 0, back), 0);
        p.scale.setScalar(THREE.MathUtils.lerp(s1, sTile, back));
      }
      lh.visible = false;
      if (wrapped) wrapGroup.current.visible = false;
      glowK = leaving ? 0.5 * (1 - dive) * (1 - back) : glowK * (1 - dive);
    }

    innerLight.current.intensity = 3.2 * glowK;
    (mats.glow as THREE.MeshBasicMaterial).opacity = 0.85 * glowK;
    glow.current.visible = glowK > 0.001;

    // corazones que salen flotando
    const hm = hearts.current;
    hm.visible = style === 'hearts' && !reopen && s > 0.2 && dive < 0.3 && !leaving;
    if (hm.visible) {
      heartSeeds.forEach((h, i) => {
        const k = seg(s, 0.25 + h.delay, 1.9 + h.delay);
        const y = spec.H * 0.5 + outCubic(k) * h.rise;
        tmp.e.set(0.3 * Math.sin(k * 6 + i), h.spin * k, 0.2 * Math.sin(k * 5 + i));
        tmp.q.setFromEuler(tmp.e);
        const scl = h.scale * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * (1 - seg(k, 0.8, 1));
        tmp.s.setScalar(Math.max(0.0001, scl));
        tmp.v.set(h.x + Math.sin(k * 4 + i) * 0.15 * h.sway, y, h.z);
        tmp.m.compose(tmp.v, tmp.q, tmp.s);
        hm.setMatrixAt(i, tmp.m);
      });
      hm.instanceMatrix.needsUpdate = true;
    }

    sparks.update(dt, now, st.gl.domElement.height);
  });

  const innerMats = wrapped ? [mats.kraft, mats.lining] : [mats.paper, mats.lining];
  const lidMats = wrapped ? [mats.lining, mats.kraft] : [mats.lining, mats.paper];

  const decor = (top: number) => (
    <>
      <group ref={lidBow} position={[0, top, 0]} scale={Math.min(1.2, 0.85 + spec.W * 0.15)}>
        {bow.map((g, i) => (
          <mesh key={i} geometry={g} material={mats.ribbon} />
        ))}
      </group>
      <group ref={tag} position={[tagPos[0], top + 0.012, tagPos[2]]} rotation={[-Math.PI / 2 + 0.35, 0, -0.35]}>
        <mesh geometry={assets.tagGeo} material={mats.tag} />
      </group>
    </>
  );

  return (
    <>
      <group ref={pivot}>
        <group position={[0, -dd.top / 2, 0]}>
          <group ref={bodyGroup}>
            <mesh geometry={box.body} material={innerMats} />
            {!wrapped && (
              <>
                <mesh geometry={box.bodyBandX} material={mats.ribbon} />
                <mesh geometry={box.bodyBandZ} material={mats.ribbon} />
              </>
            )}
            <pointLight ref={innerLight} position={[0, spec.H * 0.7, 0]} distance={2.5} decay={2} color="#ffc983" intensity={0} />
            <mesh ref={glow} geometry={assets.glowGeo} position={[0, spec.H * 0.55, 0]} material={mats.glow} />

            <group ref={lidHinge}>
              <group position={[0, 0, dd.outerD / 2]}>
                <group ref={lidSpin}>
                <mesh geometry={box.lid} material={lidMats} />
                {!wrapped && (
                  <>
                    <mesh geometry={box.lidBandX} material={mats.ribbon} />
                    <mesh geometry={box.lidBandZ} material={mats.ribbon} />
                    {decor(spec.LH)}
                  </>
                )}
                </group>
              </group>
            </group>
          </group>

          {wrapped && shellSet && shards && (
            <group ref={wrapGroup}>
              <mesh geometry={shards} material={mats.shell} frustumCulled={false} />
              <group ref={wrapDecor}>
                <mesh geometry={shellSet.bandX} material={mats.ribbon} />
                <mesh geometry={shellSet.bandZ} material={mats.ribbon} />
                {decor(shellSet.roof)}
              </group>
            </group>
          )}

          <instancedMesh ref={hearts} args={[assets.heart, mats.heart, 14]} visible={false} frustumCulled={false} />
        </group>
      </group>
      <primitive object={sparks.points} />
    </>
  );
}
