import * as THREE from 'three';
import type { DoorSize } from '../../content/types';
import { bandGeometry, Profile, ribbonStrip, sweepRoundedRect, type P2 } from './geometry';

/**
 * Caja de regalo paramétrica: la usa el regalo de bienvenida y los regalos de cada día.
 * Todas las medidas en unidades de escena (1 ≈ 28 cm). Ver docs/regalos-3d.md.
 */
export type BoxSpec = {
  W: number; // ancho del cuerpo
  D: number; // fondo del cuerpo
  H: number; // alto del cuerpo
  R: number; // radio de las esquinas verticales
  T: number; // grosor de pared
  RB: number; // redondeo de la arista inferior
  FT: number; // grosor del suelo
  FR: number; // redondeo interior suelo–pared
  lidOver: number;
  LH: number; // alto de la tapa
  LT: number; // grosor de la cara superior
  LS: number; // grosor del faldón
  LF: number; // redondeo interior de la tapa
  LR: number; // redondeo de la arista superior de la tapa
  bandW: number;
};

export function makeSpec(W: number, D: number, H: number, LH = 0.17): BoxSpec {
  return { W, D, H, R: 0.1, T: 0.032, RB: 0.04, FT: 0.035, FR: 0.035, lidOver: 0.026, LH, LT: 0.03, LS: 0.022, LF: 0.02, LR: 0.045, bandW: 0.13 };
}

/** Forma de la caja según el tamaño de la casilla del calendario. */
export function giftSpec(size: DoorSize): BoxSpec {
  switch (size) {
    case 'm':
      return makeSpec(1.7, 0.9, 0.62);
    case 'l':
      return makeSpec(0.9, 1.45, 1.45);
    case 'xl':
      return makeSpec(1.7, 1.3, 1.25, 0.2);
    default:
      return makeSpec(0.9, 0.9, 0.62);
  }
}

/** Medidas derivadas que necesitan las escenas. */
export function derived(s: BoxSpec) {
  const A = s.W / 2 - s.R;
  const B = s.D / 2 - s.R;
  const RL = s.R + s.lidOver;
  const lidY = s.H - (s.LH - s.LT) + 0.003;
  return { A, B, RL, lidY, top: lidY + s.LH, outerW: s.W + 2 * s.lidOver, outerD: s.D + 2 * s.lidOver };
}

function mirrorPath(half: P2[], a: number, order: 'up' | 'down'): P2[] {
  const plus = half.map(([d, y]) => [a + d, y] as P2);
  const minus = half.map(([d, y]) => [-(a + d), y] as P2).reverse();
  return order === 'up' ? [...plus, ...minus] : [...minus, ...plus];
}

const zBand = (g: THREE.BufferGeometry) => g.rotateY(Math.PI / 2);

/** Cuerpo hueco (material 0 papel, 1 forro), tapa (0 forro, 1 papel) y cintas que siguen la silueta. */
export function buildBoxGeometry(s: BoxSpec) {
  const { A, B, RL } = derived(s);
  const { R, T, RB, FT, FR, H, LH, LT, LS, LF, LR } = s;
  const wallN = Math.max(8, Math.round(H / 0.05));

  const body = new Profile()
    .moveTo(0, 0)
    .mark('start')
    .lineTo(R - RB, 0, 3)
    .arc(R - RB, RB, RB, -Math.PI / 2, 0, 8)
    .lineTo(R, H - T / 2, wallN)
    .arc(R - T / 2, H - T / 2, T / 2, 0, Math.PI, 10)
    .lineTo(R - T, H - 0.05, 2)
    .mark('tuck')
    .lineTo(R - T, FT + FR, wallN)
    .arc(R - T - FR, FT + FR, FR, 0, -Math.PI / 2, 8)
    .lineTo(0, FT, 3);
  const split = body.marks.tuck;
  const bodyGeo = sweepRoundedRect(body.pts, {
    a: A,
    b: B,
    cornerSegs: 12,
    split,
    capStart: 'down',
    capEnd: 'up',
    uvRef: R,
    shade: (d, y, k) => {
      if (k < split) return 1;
      if (y > FT + FR - 1e-4 && d >= R - T - 1e-4) return 0.6 + 0.4 * Math.pow((y - FT) / (H - FT), 0.7);
      return 0.62 + 0.33 * THREE.MathUtils.clamp(1 - d / (R - T), 0, 1);
    },
  });

  const lid = new Profile()
    .moveTo(0, LH - LT)
    .lineTo(RL - LS - LF, LH - LT, 3)
    .arc(RL - LS - LF, LH - LT - LF, LF, Math.PI / 2, 0, 6)
    .lineTo(RL - LS, LS / 2, 6)
    .mark('rimIn')
    .arc(RL - LS / 2, LS / 2, LS / 2, Math.PI, Math.PI * 2, 8)
    .mark('rimOut')
    .lineTo(RL, LH - LR, 6)
    .arc(RL - LR, LH - LR, LR, 0, Math.PI / 2, 12)
    .lineTo(0, LH, 3)
    .mark('end');
  const lidSplit = lid.marks.rimIn;
  const lidGeo = sweepRoundedRect(lid.pts, {
    a: A,
    b: B,
    cornerSegs: 12,
    split: lidSplit,
    capStart: 'down',
    capEnd: 'up',
    uvRef: RL,
    shade: (_d, y, k) => (k < lidSplit ? 0.55 + 0.35 * (1 - y / LH) : 1),
  });

  const bodyHalf = body.slice('start', 'tuck');
  const lidHalf = lid.slice('rimOut', 'end');
  return {
    body: bodyGeo,
    lid: lidGeo,
    bodyBandX: bandGeometry(mirrorPath(bodyHalf, A, 'down'), 0.0018, 0.0034, s.bandW),
    bodyBandZ: zBand(bandGeometry(mirrorPath(bodyHalf, B, 'down'), 0.0055, 0.0034, s.bandW)),
    lidBandX: bandGeometry(mirrorPath(lidHalf, A, 'up'), 0.0018, 0.0034, s.bandW),
    lidBandZ: zBand(bandGeometry(mirrorPath(lidHalf, B, 'up'), 0.0055, 0.0034, s.bandW)),
  };
}

/**
 * Envoltorio cerrado que cubre cuerpo y tapa (para los estilos que rompen el papel),
 * muy subdividido para poder partirlo en jirones, y sus cintas.
 */
export function buildShellGeometry(s: BoxSpec) {
  const { A, B, RL, top } = derived(s);
  const R2 = RL + 0.008;
  const bottom = -0.006;
  const roof = top + 0.006;
  const rb = 0.05;
  const rt = 0.06;
  const n = (len: number) => Math.max(4, Math.round(len / 0.045));
  const p = new Profile()
    .moveTo(0, bottom)
    .lineTo(R2 - rb, bottom, 2)
    .arc(R2 - rb, bottom + rb, rb, -Math.PI / 2, 0, 6)
    .lineTo(R2, roof - rt, n(roof - bottom))
    .mark('sideTop')
    .arc(R2 - rt, roof - rt, rt, 0, Math.PI / 2, 6)
    .lineTo(0, roof, 2)
    .mark('end');
  const geo = sweepRoundedRect(p.pts, {
    a: A,
    b: B,
    cornerSegs: 8,
    split: p.pts.length,
    capStart: 'down',
    capEnd: 'up',
    capSegments: [Math.max(4, Math.round((2 * A) / 0.07)), Math.max(4, Math.round((2 * B) / 0.07))],
    uvRef: R2,
  });

  // cintas del envoltorio: suben por los lados y cruzan por arriba
  const half = p.pts.slice(2, p.marks.end + 1);
  return {
    shell: geo,
    bandX: bandGeometry(mirrorPath(half, A, 'up'), 0.0018, 0.0034, s.bandW),
    bandZ: zBand(bandGeometry(mirrorPath(half, B, 'up'), 0.0055, 0.0034, s.bandW)),
    roof,
  };
}

const UP = new THREE.Vector3(0, 1, 0);
const KNOT_Y = 0.046;

/** Lazo de satén: cuatro lazadas, nudo y dos colas con corte en V. Origen en la cara superior. */
export function buildBowGeometry(): THREE.BufferGeometry[] {
  const loopBase: P2[] = [
    [0, 0],
    [0.045, 0.042],
    [0.11, 0.078],
    [0.18, 0.084],
    [0.224, 0.05],
    [0.21, 0.004],
    [0.155, -0.02],
    [0.08, -0.019],
    [0.012, -0.003],
  ];
  const loop = (side: 1 | -1, sc: number, elev: number, yaw: number, pitch: number) => {
    const m = new THREE.Matrix4()
      .makeTranslation(0, KNOT_Y, 0)
      .multiply(new THREE.Matrix4().makeRotationX(pitch))
      .multiply(new THREE.Matrix4().makeRotationY(yaw))
      .multiply(new THREE.Matrix4().makeScale(side, 1, 1))
      .multiply(new THREE.Matrix4().makeRotationZ(elev))
      .multiply(new THREE.Matrix4().makeScale(sc, sc, sc));
    const pts = loopBase.map(([x, y]) => new THREE.Vector3(x, y, 0).applyMatrix4(m));
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(m);
    return ribbonStrip(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), {
      width: 0.1 * Math.sqrt(sc),
      thickness: 0.004,
      segments: 72,
      widthDir: () => normal,
      cup: 0.008,
      taper: (u) => 0.45 + 0.55 * Math.pow(Math.sin(Math.PI * u), 0.55),
      twist: (u) => 0.22 * Math.sin(Math.PI * u) * side,
    });
  };

  const knotPts: THREE.Vector3[] = [];
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * Math.PI * 2;
    knotPts.push(new THREE.Vector3(0, KNOT_Y + Math.sin(th) * 0.028, Math.cos(th) * 0.034));
  }
  const knot = ribbonStrip(new THREE.CatmullRomCurve3(knotPts, true, 'centripetal'), {
    width: 0.07,
    thickness: 0.004,
    segments: 56,
    widthDir: () => new THREE.Vector3(1, 0, 0),
    cup: 0.009,
  });

  const tail = (sd: 1 | -1) => {
    const raw: [number, number, number][] = [
      [0, 0.03, 0],
      [0.018, 0.02, 0.035],
      [0.05, 0.015, 0.1],
      [0.09, 0.0095, 0.17],
      [0.13, 0.011, 0.24],
      [0.155, 0.0075, 0.27],
      [0.18, 0.007, 0.305],
    ];
    const pts = raw.map(([x, y, z]) => new THREE.Vector3(x * sd, y, z));
    const tmp = new THREE.Vector3();
    return ribbonStrip(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), {
      width: 0.1,
      thickness: 0.004,
      segments: 64,
      widthDir: (_p, t) => tmp.crossVectors(UP, t).clone(),
      cup: 0.004,
      vcut: 0.035,
      twist: (u) => 0.14 * Math.sin(u * Math.PI * 2) * sd,
    });
  };

  return [
    loop(1, 1, 0.36, 0.16, 0.1),
    loop(-1, 1, 0.36, -0.14, -0.08),
    loop(1, 0.74, 0.85, -0.62, -0.2),
    loop(-1, 0.74, 0.85, 0.6, 0.22),
    tail(1),
    tail(-1),
    knot,
  ];
}
