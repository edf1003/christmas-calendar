import { useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { config } from '../content/config';
import { introLetter } from '../content/introLetter';
import { plain } from '../lib/markdown';
import { heartShape, roundedRectShape, tissueGeometry } from './gift3d/geometry';
import { buildBowGeometry, buildBoxGeometry, makeSpec } from './gift3d/parametric';
import { Sparks } from './gift3d/Sparks';
import { makeEnvelopeLiner, makeLetter, makePaperGrain, makeWrappingPaper } from './gift3d/textures';

/** 'closing' = la apertura al revés: la carta se pliega, vuelve al sobre, a la caja y se cierra la tapa. */
export type BoxStage = 'closed' | 'shaking' | 'opening' | 'closing';

/** Duraciones (segundos) que también usa GiftBox para encadenar las fases. */
export const SHAKE_DURATION = 0.48;
export const OPEN_DURATION = 7.25;
/** La vuelta va algo más rápida que la apertura y empieza con un instante de pausa en la carta. */
const CLOSE_SPEED = 1.35;
const CLOSE_HOLD = 0.4;
export const CLOSE_DURATION = OPEN_DURATION / CLOSE_SPEED + CLOSE_HOLD;
const CAMERA_HOME = new THREE.Vector3(0, 1.45, 3.15);

/* ─────────────── Medidas de la caja (unidades ≈ 28 cm) ─────────────── */

const W = 1.08;
const D = 0.82;
const H = 0.6;
const R = 0.1; // radio de las esquinas verticales
const A = W / 2 - R; // medio ancho del núcleo
const B = D / 2 - R; // medio fondo del núcleo
const T = 0.032; // grosor de pared
const FT = 0.035; // grosor del suelo

const LH = 0.17; // alto de la tapa
const LT = 0.03; // grosor de la cara superior
const LID_Y = H - (LH - LT) + 0.003; // la tapa apoya en el borde de la caja


/* ─────────────── Sobre y carta ─────────────── */

const EW = 0.6;
const EH = 0.42;
const FH = EH * 0.6; // alto de la solapa
const LPW = 0.54; // carta: ancho
const LPH = 0.36; // carta: alto de cada mitad (doblada por la mitad)

const ENV_REST = new THREE.Vector3(0, FT + 0.018, 0);
const ENV_CTRL = new THREE.Vector3(0, 1.25, -0.05);
const ENV_FINAL = new THREE.Vector3(0, 0.95, 0.2);

/* ─────────────── Cámara ─────────────── */

type Shot = { pos: THREE.Vector3; target: THREE.Vector3 };
const ORBIT_TARGET = new THREE.Vector3(0, 0.4, 0);
const SHOT_ABOVE: Shot = { pos: new THREE.Vector3(0, 1.85, 0.8), target: new THREE.Vector3(0, 0.1, 0.02) };
const SHOT_INSIDE: Shot = { pos: new THREE.Vector3(0, 1.62, 0.5), target: new THREE.Vector3(0, 0.05, 0) };
const SHOT_FRONT: Shot = { pos: new THREE.Vector3(0, 1.07, 1.95), target: ENV_FINAL.clone() };
const ENV_TILT = -Math.atan2(SHOT_FRONT.pos.y - ENV_FINAL.y, SHOT_FRONT.pos.z - ENV_FINAL.z);
const CAM_DIST_LOCAL = SHOT_FRONT.pos.distanceTo(ENV_FINAL);
/** Distancia final carta–cámara: la carta (0.54 × 0.72) ocupa ~80 % del alto con zoom 1. */
const LETTER_DIST = 1.57;
const LETTER_Z_FINAL = CAM_DIST_LOCAL - LETTER_DIST;

/**
 * Encuadre adaptado a la pantalla. El lienzo ocupa toda la pantalla, así que el zoom de la
 * cámara decide cuánto se ve:
 *  - cerrada: la caja mide lo mismo que en una tarjeta de ~400 px (no se agiganta en escritorio);
 *  - abriéndose: se ve todo el plano diseñado sin recortes, y la carta final cabe a lo ancho
 *    con margen en móviles en vertical.
 */
function frameZoom(width: number, height: number, t: number, opening: boolean) {
  const aspect = width / height;
  const cardW = Math.min(width * 0.92, width >= 900 ? 460 : 420);
  const cardH = Math.min(cardW * 1.2, height * 0.6);
  const closed = cardH / height;
  const open = Math.min(1, aspect / 0.68);
  return opening ? THREE.MathUtils.lerp(closed, open, inOutCubic(seg(t, 0.3, 2.0))) : closed;
}

/* ─────────────── Easing ─────────────── */

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const inOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const inCubic = (x: number) => x * x * x;
const outBack = (x: number, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);

/* ─────────────── Construcción de geometrías ─────────────── */

const INTRO_SPEC = makeSpec(W, D, H, LH);
const buildBox = () => buildBoxGeometry(INTRO_SPEC);
const buildBow = buildBowGeometry;
const UP = new THREE.Vector3(0, 1, 0);

function buildEnvelope() {
  const hw = EW / 2;
  const hh = EH / 2;
  const side = (s: 1 | -1) => {
    const sh = new THREE.Shape();
    sh.moveTo(s * hw, hh - 0.004);
    sh.lineTo(s * 0.04, 0.008);
    sh.quadraticCurveTo(s * -0.012, -0.012, s * 0.035, -0.04);
    sh.lineTo(s * hw, -hh + 0.004);
    sh.closePath();
    return new THREE.ShapeGeometry(sh, 12);
  };
  const bottom = new THREE.Shape();
  bottom.moveTo(-hw + 0.002, -hh);
  bottom.lineTo(hw - 0.002, -hh);
  bottom.lineTo(0.055, 0.012);
  bottom.quadraticCurveTo(0, 0.05, -0.055, 0.012);
  bottom.closePath();

  const flap = new THREE.Shape();
  flap.moveTo(-hw, 0);
  flap.lineTo(hw, 0);
  flap.lineTo(0.065, -FH + 0.04);
  flap.quadraticCurveTo(0, -FH - 0.006, -0.065, -FH + 0.04);
  flap.closePath();

  // lacre: disco irregular con borde redondeado + corazón en relieve
  const prof = [
    [0.0001, 0],
    [0.04, 0],
    [0.047, 0.0025],
    [0.049, 0.006],
    [0.046, 0.0095],
    [0.038, 0.0118],
    [0.0001, 0.012],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const seal = new THREE.LatheGeometry(prof, 56);
  const sp = seal.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const z = sp.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.03) {
      const ang = Math.atan2(z, x);
      const k = 1 + 0.07 * Math.sin(ang * 7 + 1) + 0.035 * Math.sin(ang * 13);
      sp.setX(i, x * k);
      sp.setZ(i, z * k);
    }
  }
  seal.rotateX(Math.PI / 2);
  seal.computeVertexNormals();
  const heart = new THREE.ExtrudeGeometry(heartShape(0.05), {
    depth: 0.0018,
    bevelEnabled: true,
    bevelThickness: 0.0012,
    bevelSize: 0.0012,
    bevelSegments: 3,
    curveSegments: 18,
  });

  const half = (upper: boolean) => {
    const g = new THREE.PlaneGeometry(LPW, LPH);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5 + (upper ? 0.5 : 0));
    return g;
  };
  const back = new THREE.PlaneGeometry(LPW, LPH);
  back.rotateY(Math.PI);

  return {
    pocketL: side(-1),
    pocketR: side(1),
    pocketB: new THREE.ShapeGeometry(bottom, 12),
    flap: new THREE.ShapeGeometry(flap, 16),
    inner: new THREE.ShapeGeometry(roundedRectShape(EW - 0.012, EH - 0.012, 0.004), 4),
    seal,
    heart,
    letterLower: half(false),
    letterUpper: half(true),
    letterBack: back,
  };
}

function useGiftAssets() {
  return useMemo(() => {
    const wrap = makeWrappingPaper();
    const grain = makePaperGrain(3);
    const liner = makeEnvelopeLiner();
    liner.repeat.set(9, 9);
    const letterTex = makeLetter({
      recipient: plain(config.recipientName),
      sender: plain(config.senderName),
      year: config.year,
      paragraphs: introLetter.paragraphs,
      closing: introLetter.closing,
    });

    const ribbon = new THREE.MeshPhysicalMaterial({
      color: '#d6ad57',
      roughness: 0.3,
      metalness: 0.45,
      sheen: 1,
      sheenColor: new THREE.Color('#fff0c2'),
      sheenRoughness: 0.35,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
      side: THREE.DoubleSide,
    });
    const paper = new THREE.MeshPhysicalMaterial({
      map: wrap,
      roughness: 0.46,
      clearcoat: 0.3,
      clearcoatRoughness: 0.45,
      bumpMap: grain,
      bumpScale: 0.12,
      vertexColors: true,
    });
    const lining = new THREE.MeshStandardMaterial({
      color: '#f3e3cb',
      roughness: 0.92,
      bumpMap: grain,
      bumpScale: 0.8,
      vertexColors: true,
    });
    const paperish = (color: string) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.82, bumpMap: grain, bumpScale: 0.35, side: THREE.DoubleSide });

    const mats = {
      ribbon,
      paper,
      lining,
      tissueA: paperish('#d98c9e'),
      tissueB: paperish('#e3c3ab'),
      envOuter: new THREE.MeshStandardMaterial({ color: '#eadbbf', roughness: 0.8, bumpMap: grain, bumpScale: 0.35 }),
      envFront: paperish('#f0e2c8'),
      envSide: paperish('#e8d6b6'),
      linerFront: new THREE.MeshStandardMaterial({ map: liner, roughness: 0.75 }),
      linerBack: new THREE.MeshStandardMaterial({ map: liner, roughness: 0.75, side: THREE.BackSide }),
      wax: new THREE.MeshPhysicalMaterial({
        color: '#8b1a2c',
        roughness: 0.3,
        clearcoat: 0.85,
        clearcoatRoughness: 0.22,
      }),
      letterFront: new THREE.MeshStandardMaterial({
        map: letterTex,
        roughness: 0.88,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: letterTex,
        emissiveIntensity: 0.55,
      }),
      letterBack: new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.88, bumpMap: grain, bumpScale: 0.25 }),
    };

    const box = buildBox();
    const bow = buildBow();
    const env = buildEnvelope();
    const tissueBase = {
      hw: A + R - T - 0.012,
      hd: B + R - T - 0.012,
      cornerR: R - T - 0.012,
      floorY: FT,
      rest: [EW / 2, EH / 2] as [number, number],
    };
    const tissueA = tissueGeometry({ ...tissueBase, riseClosed: 0.36, riseOpen: H - FT + 0.04, seed: 1.7 });
    const tissueB = tissueGeometry({
      ...tissueBase,
      hw: tissueBase.hw - 0.008,
      hd: tissueBase.hd - 0.008,
      floorY: FT + 0.003,
      riseClosed: 0.3,
      riseOpen: H - FT - 0.01,
      seed: 5.3,
    });

    const textures = [wrap, grain, liner, letterTex];
    const geometries = [
      ...Object.values(box),
      ...bow,
      ...Object.values(env),
      tissueA,
      tissueB,
    ] as THREE.BufferGeometry[];

    return { mats, box, bow, env, tissueA, tissueB, textures, geometries };
  }, []);
}

/* ─────────────── Director: toda la coreografía en un único reloj ─────────────── */

function camLerp(from: Shot, to: Shot, e: number, outPos: THREE.Vector3, outTarget: THREE.Vector3) {
  outTarget.lerpVectors(from.target, to.target, e);
  const s0 = new THREE.Spherical().setFromVector3(from.pos.clone().sub(from.target));
  const s1 = new THREE.Spherical().setFromVector3(to.pos.clone().sub(to.target));
  let dTheta = s1.theta - s0.theta;
  while (dTheta > Math.PI) dTheta -= Math.PI * 2;
  while (dTheta < -Math.PI) dTheta += Math.PI * 2;
  const s = new THREE.Spherical(
    THREE.MathUtils.lerp(s0.radius, s1.radius, e),
    THREE.MathUtils.lerp(s0.phi, s1.phi, e),
    s0.theta + dTheta * e,
  );
  outPos.setFromSpherical(s).add(outTarget);
}

function GiftDirector({ stage, shakeLevel }: { stage: BoxStage; shakeLevel: number }) {
  const assets = useGiftAssets();
  const { mats, box, bow, env: envGeo } = assets;
  const sparks = useMemo(() => new Sparks(300), []);

  const boxGroup = useRef<THREE.Group>(null!);
  const lid = useRef<THREE.Group>(null!);
  const bowGroup = useRef<THREE.Group>(null!);
  const tissueA = useRef<THREE.Mesh>(null!);
  const tissueB = useRef<THREE.Mesh>(null!);
  const innerLight = useRef<THREE.PointLight>(null!);
  const env = useRef<THREE.Group>(null!);
  const envBody = useRef<THREE.Group>(null!);
  const flap = useRef<THREE.Group>(null!);
  const seal = useRef<THREE.Group>(null!);
  const letter = useRef<THREE.Group>(null!);
  const hinge = useRef<THREE.Group>(null!);

  const clock = useRef({ stage: '' as BoxStage | '', t0: 0, burst: false, pop: false, trail: 0 });
  const camStart = useRef<Shot>({ pos: new THREE.Vector3(), target: ORBIT_TARGET.clone() });
  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      v: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      qSpin: new THREE.Quaternion(),
      qRest: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.1)),
      qFinal: new THREE.Quaternion().setFromEuler(new THREE.Euler(ENV_TILT, 0, 0)),
    }),
    [],
  );

  useEffect(
    () => () => {
      assets.geometries.forEach((g) => g.dispose());
      assets.textures.forEach((t) => t.dispose());
      Object.values(assets.mats).forEach((m) => m.dispose());
      sparks.dispose();
    },
    [assets, sparks],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const now = state.clock.elapsedTime;
    const c = clock.current;
    if (c.stage !== stage) {
      c.stage = stage;
      c.t0 = now;
      c.burst = false;
      c.pop = false;
      if (stage === 'opening') {
        camStart.current.pos.copy(state.camera.position);
        camStart.current.target.copy(ORBIT_TARGET);
      }
      if (stage === 'closing') {
        // al volver, la cámara acaba donde empieza la escena del regalo cerrado
        camStart.current.pos.copy(CAMERA_HOME);
        camStart.current.target.copy(ORBIT_TARGET);
      }
    }
    const closing = stage === 'closing';
    // al cerrar, el mismo reloj de la apertura corre hacia atrás
    const t = closing
      ? Math.max(0, OPEN_DURATION - Math.max(0, now - c.t0 - CLOSE_HOLD) * CLOSE_SPEED)
      : now - c.t0;
    const opening = stage === 'opening' || closing;

    const cam = state.camera as THREE.PerspectiveCamera;
    const zoom = frameZoom(state.size.width, state.size.height, t, opening);
    if (Math.abs(cam.zoom - zoom) > 1e-4) {
      cam.zoom = zoom;
      cam.updateProjectionMatrix();
    }

    /* ── caja: reposo, sacudida y "aplastar y rebotar" al abrir ── */
    const bg = boxGroup.current;
    bg.position.set(0, 0, 0);
    bg.rotation.set(0, 0, 0);
    bg.scale.set(1, 1, 1);
    lid.current.position.set(0, LID_Y, 0);
    lid.current.rotation.set(0, 0, 0);
    lid.current.visible = true;
    bowGroup.current.rotation.set(0, 0, 0);

    if (stage === 'closed') {
      bg.position.y = Math.sin(now * 1.4) * 0.012;
      const breathe = 1 + Math.sin(now * 2.1) * 0.012;
      bowGroup.current.scale.set(breathe, 1 + Math.sin(now * 2.1 + 0.6) * 0.018, breathe);
    } else if (stage === 'shaking') {
      // cada toque sacude un poco más fuerte
      const k = (1 - clamp01(t / SHAKE_DURATION)) * (0.55 + 0.25 * Math.min(3, Math.max(1, shakeLevel)));
      bg.position.y = Math.abs(Math.sin((t * Math.PI) / 0.16)) * 0.035 * k;
      bg.rotation.z = Math.sin(t * 38) * 0.08 * k;
      bg.rotation.x = Math.sin(t * 29 + 1) * 0.035 * k;
      lid.current.position.y = LID_Y + Math.abs(Math.sin(t * 45)) * 0.014 * k;
      bowGroup.current.rotation.z = Math.sin(t * 50) * 0.1 * k;
    } else if (opening) {
      const squash = Math.sin(seg(t, 0, 0.3) * Math.PI);
      const rebound = Math.sin(seg(t, 0.3, 0.62) * Math.PI);
      bg.scale.set(1 + 0.016 * squash - 0.008 * rebound, 1 - 0.04 * squash + 0.022 * rebound, 1 + 0.016 * squash - 0.008 * rebound);

      // la tapa salta y se aleja girando hacia atrás
      const f = seg(t, 0.3, 1.75);
      const e = inOutSine(f);
      const p0 = new THREE.Vector3(0, LID_Y, 0);
      const p1 = new THREE.Vector3(0, LID_Y + 0.62, 0.06);
      const p2 = new THREE.Vector3(-0.55, LID_Y + 1.05, -0.75);
      const p3 = new THREE.Vector3(-1.6, LID_Y + 0.95, -2.1);
      const u = 1 - e;
      lid.current.position
        .copy(p0)
        .multiplyScalar(u * u * u)
        .addScaledVector(p1, 3 * u * u * e)
        .addScaledVector(p2, 3 * u * e * e)
        .addScaledVector(p3, e * e * e);
      lid.current.rotation.set(-1.05 * e, 0.9 * e, 0.42 * e + Math.sin(f * 18) * 0.06 * (1 - f));
      lid.current.visible = t < 1.9;
      const jig = t > 0.3 ? Math.exp(-(t - 0.3) * 3.2) : 0;
      bowGroup.current.rotation.z = Math.sin(t * 26) * 0.14 * jig;
      bowGroup.current.rotation.x = Math.sin(t * 21 + 1) * 0.08 * jig;
    }

    /* ── papel de seda que se ahueca y luz cálida dentro ── */
    const fluffA = opening ? outBack(seg(t, 0.4, 1.3), 2.2) : 0;
    const fluffB = opening ? outBack(seg(t, 0.5, 1.45), 2.4) : 0;
    if (tissueA.current.morphTargetInfluences) tissueA.current.morphTargetInfluences[0] = Math.max(0, fluffA);
    if (tissueB.current.morphTargetInfluences) tissueB.current.morphTargetInfluences[0] = Math.max(0, fluffB);
    innerLight.current.intensity = opening ? 0.7 * outCubic(seg(t, 0.35, 1.3)) * (1 - 0.65 * seg(t, 3.6, 4.6)) : 0;

    if (stage === 'opening' && !c.burst && t > 0.42) {
      c.burst = true;
      sparks.emit(tmp.v.set(0, H, 0), 80, {
        radius: [0.45, 0.04, 0.32],
        speed: 0.22,
        up: 0.55,
        life: [1.1, 2.4],
        size: [0.022, 0.06],
      });
    }

    /* ── el sobre sube desde el fondo, gira y se planta delante ── */
    const rise = opening ? seg(t, 2.7, 4.15) : 0;
    const er = inOutCubic(rise);
    const uu = 1 - er;
    const ev = env.current;
    ev.position
      .copy(ENV_REST)
      .multiplyScalar(uu * uu)
      .addScaledVector(ENV_CTRL, 2 * uu * er)
      .addScaledVector(ENV_FINAL, er * er);
    const envBase = ev.position.clone();
    const bob = opening ? Math.sin(now * 1.7) * 0.006 * seg(t, 3.9, 4.3) * (1 - seg(t, 5.6, 6)) : 0;
    ev.position.y += bob;
    tmp.q.slerpQuaternions(tmp.qRest, tmp.qFinal, inOutCubic(seg(rise, 0.18, 1)));
    tmp.qSpin.setFromAxisAngle(UP, Math.PI * 2 * inOutSine(seg(rise, 0.1, 0.95)));
    ev.quaternion.copy(tmp.qSpin).multiply(tmp.q);

    /* ── cámara: se asoma, entra en la caja y vuelve al frente con el sobre ── */
    if (opening) {
      if (t < 2.05) camLerp(camStart.current, SHOT_ABOVE, inOutCubic(seg(t, 0.3, 2.05)), tmp.pos, tmp.target);
      else if (t < 2.75) camLerp(SHOT_ABOVE, SHOT_INSIDE, inOutSine(seg(t, 2.05, 2.75)), tmp.pos, tmp.target);
      else {
        // sigue al sobre mientras sube: el objetivo pasa del fondo de la caja al propio sobre
        const follow = tmp.v.lerpVectors(SHOT_INSIDE.target, envBase, inOutCubic(seg(t, 2.75, 3.35)));
        const from = { pos: SHOT_INSIDE.pos.clone().sub(SHOT_INSIDE.target).add(follow), target: follow };
        const to = { pos: SHOT_FRONT.pos.clone().sub(SHOT_FRONT.target).add(follow), target: follow };
        camLerp(from, to, inOutCubic(seg(t, 2.75, 4.15)), tmp.pos, tmp.target);
      }
      if (t > 4.15) tmp.pos.x += Math.sin((t - 4.15) * 0.7) * 0.012;
      cam.position.copy(tmp.pos);
      cam.lookAt(tmp.target);
    }

    if (stage === 'opening' && t > 2.8 && t < 4.0) {
      c.trail += dt * 45;
      const n = Math.floor(c.trail);
      if (n > 0) {
        c.trail -= n;
        sparks.emit(ev.position, n, { radius: [0.22, 0.05, 0.12], speed: 0.08, up: -0.05, life: [0.7, 1.4], size: [0.018, 0.04] });
      }
    }

    /* ── lacre que salta, solapa que se abre, carta que sale y se despliega ── */
    const pop = opening ? Math.sin(seg(t, 4.2, 4.5) * Math.PI) : 0;
    seal.current.scale.setScalar(1 + 0.28 * pop);
    if (stage === 'opening' && !c.pop && t > 4.36) {
      c.pop = true;
      seal.current.getWorldPosition(tmp.v);
      sparks.emit(tmp.v, 30, { radius: [0.03, 0.03, 0.03], speed: 0.6, up: 0.25, life: [0.6, 1.3], size: [0.015, 0.035] });
    }
    flap.current.rotation.x = opening ? -(Math.PI + 0.25) * inOutCubic(seg(t, 4.4, 5.15)) : 0;

    const slide = opening ? inOutCubic(seg(t, 5.0, 5.85)) : 0;
    const forward = opening ? inOutCubic(seg(t, 5.8, 6.5)) : 0;
    const slideY = -0.012 + slide * EH * 0.78;
    const lg = letter.current;
    const idle = opening ? seg(t, OPEN_DURATION, OPEN_DURATION + 1) : 0;
    lg.position.set(
      0,
      THREE.MathUtils.lerp(slideY, -LPH / 2 + 0.035, forward) + Math.sin(now * 1.1) * 0.004 * idle,
      THREE.MathUtils.lerp(0.0055, LETTER_Z_FINAL, forward),
    );
    lg.rotation.set(
      Math.sin(now * 0.8) * 0.012 * idle,
      Math.sin(forward * Math.PI) * -0.18 + Math.sin(now * 0.6) * 0.02 * idle,
      Math.sin(forward * Math.PI) * 0.07,
    );
    hinge.current.rotation.x = Math.PI * (1 - (opening ? inOutCubic(seg(t, 6.2, 6.95)) : 0));

    const drop = opening ? inCubic(seg(t, 5.95, 6.7)) : 0;
    envBody.current.position.y = -0.95 * drop;
    envBody.current.rotation.z = 0.3 * drop;
    envBody.current.visible = drop < 0.999;

    sparks.update(dt, now, state.gl.domElement.height);
  });

  return (
    <>
      <group ref={boxGroup}>
        {/* cuerpo hueco: papel por fuera, forro por dentro */}
        <mesh geometry={box.body} material={[mats.paper, mats.lining]} castShadow receiveShadow />
        <mesh geometry={box.bodyBandX} material={mats.ribbon} castShadow receiveShadow />
        <mesh geometry={box.bodyBandZ} material={mats.ribbon} castShadow receiveShadow />

        <mesh ref={tissueA} geometry={assets.tissueA} material={mats.tissueA} morphTargetInfluences={[0]} castShadow receiveShadow />
        <mesh ref={tissueB} geometry={assets.tissueB} material={mats.tissueB} morphTargetInfluences={[0]} castShadow receiveShadow />

        <pointLight ref={innerLight} position={[0, 0.45, 0]} distance={1.6} decay={2} color="#ffc983" intensity={0} />

        <group ref={lid} position={[0, LID_Y, 0]}>
          <mesh geometry={box.lid} material={[mats.lining, mats.paper]} castShadow receiveShadow />
          <mesh geometry={box.lidBandX} material={mats.ribbon} castShadow receiveShadow />
          <mesh geometry={box.lidBandZ} material={mats.ribbon} castShadow receiveShadow />
          <group position={[0, LH, 0]} scale={1.3}>
            <group ref={bowGroup}>
            {bow.map((g, i) => (
              <mesh key={i} geometry={g} material={mats.ribbon} castShadow receiveShadow />
            ))}
            </group>
          </group>
        </group>
      </group>

      {/* sobre con lacre, solapa con bisagra y carta doblada dentro */}
      <group ref={env} position={ENV_REST.toArray()}>
        <group ref={envBody}>
          <RoundedBox args={[EW, EH, 0.005]} radius={0.0024} smoothness={2} material={mats.envOuter} castShadow receiveShadow />
          <mesh geometry={envGeo.inner} position-z={0.0028} material={mats.linerFront} />
          <mesh geometry={envGeo.pocketL} position-z={0.0105} material={mats.envSide} receiveShadow />
          <mesh geometry={envGeo.pocketR} position-z={0.0105} material={mats.envSide} receiveShadow />
          <mesh geometry={envGeo.pocketB} position-z={0.0118} material={mats.envFront} receiveShadow />
          <group ref={flap} position={[0, EH / 2, 0.0015]}>
            <mesh geometry={envGeo.flap} position-z={0.0125} material={mats.envFront} receiveShadow />
            <mesh geometry={envGeo.flap} position-z={0.0125} material={mats.linerBack} />
            <group ref={seal} position={[0, -FH + 0.052, 0.0137]}>
              <mesh geometry={envGeo.seal} material={mats.wax} castShadow />
              <mesh geometry={envGeo.heart} position-z={0.0105} material={mats.wax} />
            </group>
          </group>
        </group>

        <group ref={letter} position={[0, -0.012, 0.0055]}>
          <mesh geometry={envGeo.letterLower} material={mats.letterFront} />
          <mesh geometry={envGeo.letterBack} material={mats.letterBack} />
          <group ref={hinge} position={[0, LPH / 2, 0]} rotation-x={Math.PI}>
            <group position={[0, LPH / 2, -0.0012]}>
              <mesh geometry={envGeo.letterUpper} material={mats.letterFront} />
              <mesh geometry={envGeo.letterBack} material={mats.letterBack} />
            </group>
          </group>
        </group>
      </group>

      <primitive object={sparks.points} />
    </>
  );
}

/** Escena 3D: caja de regalo artesanal con sobre y carta, luces de estudio cálidas y brillo suave. */
export function GiftBoxScene({ stage, shakeLevel = 1 }: { stage: BoxStage; shakeLevel?: number }) {
  return (
    <>
      <hemisphereLight args={['#fff1dc', '#6a4058', 0.8]} />
      <directionalLight
        position={[2.4, 4.2, 3]}
        intensity={1.8}
        color="#fff4e6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.04}
        shadow-camera-left={-1.3}
        shadow-camera-right={1.3}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.1}
        shadow-camera-near={1}
        shadow-camera-far={12}
      />
      <directionalLight position={[-3, 2.2, -2.6]} intensity={1.2} color="#ffcf9e" />
      <pointLight position={[2, 0.6, 2.4]} intensity={0.9} color="#ffd9e2" />

      <Environment resolution={128} frames={1} environmentIntensity={0.45}>
        <Lightformer form="rect" intensity={2.4} color="#fff3e0" position={[0, 4, 2]} scale={[6, 2.5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#ffd6a8" position={[-4, 1.5, -1]} scale={[3, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.1} color="#f7c0cf" position={[4, 1, 1.5]} scale={[3, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={3} color="#ffffff" position={[1.5, 3, 3]} scale={1} target={[0, 0, 0]} />
      </Environment>

      <GiftDirector stage={stage} shakeLevel={shakeLevel} />

      <ContactShadows position={[0, -0.002, 0]} opacity={0.65} scale={2.3} blur={2.2} far={0.7} resolution={512} color="#1a0a14" />

      {stage !== 'opening' && stage !== 'closing' && (
        <OrbitControls
          target={ORBIT_TARGET.toArray()}
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI * (44 / 180)}
          maxPolarAngle={Math.PI * (80 / 180)}
          autoRotate={stage === 'closed'}
          autoRotateSpeed={0.55}
          rotateSpeed={0.6}
        />
      )}
    </>
  );
}
