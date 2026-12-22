import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flowerGenes, jitterSet } from '../../lib/seed';
import { azar } from '../cielo';

/** Altura a la que queda la flor sobre el suelo. */
export const TALLO = 1.15;

/* ─────────────── Especies ─────────────── */

/** Un piso de pétalos. Los ángulos van de 0 (cerrado, vertical) a π/2 (abierto del todo). */
type Piso = {
  n: number;
  largo: number;
  ancho: number;
  cerrado: number;
  abierto: number;
  /** Cuánto se dobla la punta hacia fuera al abrirse (negativo: hacia dentro). */
  rizo: number;
  /** Cuenco: los bordes se curvan hacia el centro. */
  cuenco: number;
  /** 0 = punta redonda, 1 = en pico. */
  pico: number;
  /** Borde ondulado. */
  onda?: number;
  /** Escotadura en la punta. */
  muesca?: number;
  y?: number;
  r?: number;
  /** Más claro (positivo) o más oscuro que el color base. */
  luz?: number;
};
type Centro = 'boton' | 'estambres' | 'lirio' | 'oscuro' | 'nada';
type Hoja = 'ancha' | 'lanza' | 'fina' | 'dentada';
type Especie = { pisos: Piso[]; centro: Centro; hoja: Hoja; inclina: number; garganta?: 'clara' | 'oscura' };

const especies = {
  tulipan: {
    pisos: [
      { n: 3, largo: 0.8, ancho: 0.36, cerrado: 0.03, abierto: 0.3, rizo: 0.2, cuenco: 1.25, pico: 0.4, r: 0.05 },
      { n: 3, largo: 0.78, ancho: 0.34, cerrado: 0.0, abierto: 0.2, rizo: 0.08, cuenco: 1.3, pico: 0.4, r: 0.035, luz: 0.05 },
    ],
    centro: 'estambres',
    hoja: 'lanza',
    inclina: 0.42,
    garganta: 'clara',
  },
  margarita: {
    pisos: [
      { n: 19, largo: 0.6, ancho: 0.082, cerrado: 0.12, abierto: 1.5, rizo: 0.1, cuenco: 0.5, pico: 0.1, muesca: 0.03, r: 0.1 },
      { n: 17, largo: 0.55, ancho: 0.078, cerrado: 0.08, abierto: 1.36, rizo: 0.05, cuenco: 0.5, pico: 0.1, muesca: 0.03, r: 0.09, y: 0.018, luz: 0.05 },
    ],
    centro: 'boton',
    hoja: 'dentada',
    inclina: 0.75,
  },
  rosa: {
    pisos: [
      { n: 5, largo: 0.62, ancho: 0.37, cerrado: 0.08, abierto: 1.2, rizo: 0.62, cuenco: 0.75, pico: 0.12, onda: 0.012, r: 0.05 },
      { n: 5, largo: 0.58, ancho: 0.35, cerrado: 0.05, abierto: 0.88, rizo: 0.6, cuenco: 0.95, pico: 0.1, onda: 0.01, r: 0.045, y: 0.02, luz: 0.02 },
      { n: 5, largo: 0.53, ancho: 0.31, cerrado: 0.02, abierto: 0.58, rizo: 0.52, cuenco: 1.2, pico: 0.08, r: 0.04, y: 0.03, luz: 0.03 },
      { n: 4, largo: 0.47, ancho: 0.26, cerrado: 0, abierto: 0.33, rizo: 0.36, cuenco: 1.6, pico: 0.05, r: 0.03, y: 0.05, luz: 0.0 },
      { n: 3, largo: 0.42, ancho: 0.19, cerrado: 0, abierto: 0.12, rizo: 0.2, cuenco: 2.2, pico: 0, r: 0.02, y: 0.07, luz: -0.05 },
      { n: 2, largo: 0.38, ancho: 0.13, cerrado: 0, abierto: 0.02, rizo: 0.05, cuenco: 2.8, pico: 0, r: 0.01, y: 0.08, luz: -0.09 },
    ],
    centro: 'nada',
    hoja: 'dentada',
    inclina: 0.55,
  },
  peonia: {
    pisos: [
      { n: 8, largo: 0.68, ancho: 0.35, cerrado: 0.06, abierto: 1.22, rizo: 0.12, cuenco: 0.95, pico: 0, onda: 0.022, r: 0.06 },
      { n: 7, largo: 0.62, ancho: 0.31, cerrado: 0.05, abierto: 0.95, rizo: 0.02, cuenco: 1.05, pico: 0, onda: 0.028, r: 0.055, y: 0.02, luz: 0.03 },
      { n: 9, largo: 0.52, ancho: 0.22, cerrado: 0.03, abierto: 0.74, rizo: -0.1, cuenco: 1.1, pico: 0, onda: 0.04, muesca: 0.05, r: 0.05, y: 0.03, luz: 0.06 },
      { n: 10, largo: 0.44, ancho: 0.17, cerrado: 0.02, abierto: 0.5, rizo: -0.16, cuenco: 1.2, pico: 0, onda: 0.045, muesca: 0.06, r: 0.04, y: 0.04, luz: 0.1 },
      { n: 8, largo: 0.37, ancho: 0.13, cerrado: 0, abierto: 0.26, rizo: -0.1, cuenco: 1.4, pico: 0, onda: 0.04, muesca: 0.06, r: 0.025, y: 0.05, luz: 0.13 },
    ],
    centro: 'estambres',
    hoja: 'dentada',
    inclina: 0.5,
  },
  lirio: {
    pisos: [
      { n: 3, largo: 0.98, ancho: 0.2, cerrado: 0.02, abierto: 0.72, rizo: 1.05, cuenco: 0.7, pico: 0.9, onda: 0.012, r: 0.03 },
      { n: 3, largo: 0.94, ancho: 0.245, cerrado: 0.01, abierto: 0.66, rizo: 0.98, cuenco: 0.75, pico: 0.8, onda: 0.02, r: 0.02, y: 0.01, luz: 0.04 },
    ],
    centro: 'lirio',
    hoja: 'lanza',
    inclina: 0.95,
    garganta: 'clara',
  },
  anemona: {
    pisos: [
      { n: 7, largo: 0.62, ancho: 0.27, cerrado: 0.05, abierto: 1.26, rizo: -0.12, cuenco: 0.6, pico: 0.12, r: 0.05 },
      { n: 6, largo: 0.57, ancho: 0.24, cerrado: 0.03, abierto: 1.08, rizo: -0.16, cuenco: 0.7, pico: 0.12, r: 0.045, y: 0.02, luz: 0.05 },
    ],
    centro: 'oscuro',
    hoja: 'fina',
    inclina: 0.7,
    garganta: 'clara',
  },
  dalia: {
    pisos: [
      { n: 13, largo: 0.64, ancho: 0.135, cerrado: 0.08, abierto: 1.52, rizo: 0.12, cuenco: 1.7, pico: 0.45, r: 0.05 },
      { n: 13, largo: 0.6, ancho: 0.13, cerrado: 0.07, abierto: 1.3, rizo: 0.06, cuenco: 1.8, pico: 0.45, r: 0.05, y: 0.025, luz: 0.02 },
      { n: 12, largo: 0.53, ancho: 0.12, cerrado: 0.05, abierto: 1.07, rizo: 0, cuenco: 1.9, pico: 0.45, r: 0.045, y: 0.05, luz: 0.03 },
      { n: 11, largo: 0.44, ancho: 0.105, cerrado: 0.03, abierto: 0.82, rizo: -0.1, cuenco: 2, pico: 0.45, r: 0.04, y: 0.07, luz: 0.02 },
      { n: 9, largo: 0.34, ancho: 0.085, cerrado: 0.02, abierto: 0.55, rizo: -0.25, cuenco: 2.1, pico: 0.45, r: 0.03, y: 0.09, luz: -0.02 },
      { n: 6, largo: 0.25, ancho: 0.065, cerrado: 0, abierto: 0.25, rizo: -0.4, cuenco: 2.2, pico: 0.45, r: 0.015, y: 0.1, luz: -0.08 },
    ],
    centro: 'nada',
    hoja: 'ancha',
    inclina: 0.6,
  },
  amapola: {
    pisos: [
      { n: 3, largo: 0.7, ancho: 0.5, cerrado: 0.05, abierto: 0.98, rizo: 0.12, cuenco: 0.62, pico: 0, onda: 0.035, r: 0.03 },
      { n: 3, largo: 0.65, ancho: 0.45, cerrado: 0.02, abierto: 0.74, rizo: 0.06, cuenco: 0.75, pico: 0, onda: 0.04, r: 0.03, y: 0.015, luz: 0.04 },
    ],
    centro: 'oscuro',
    hoja: 'fina',
    inclina: 0.5,
    garganta: 'oscura',
  },
  cosmos: {
    pisos: [{ n: 8, largo: 0.66, ancho: 0.205, cerrado: 0.06, abierto: 1.36, rizo: 0.06, cuenco: 0.4, pico: 0, muesca: 0.06, onda: 0.012, r: 0.06 }],
    centro: 'boton',
    hoja: 'fina',
    inclina: 0.78,
    garganta: 'oscura',
  },
} satisfies Record<string, Especie>;

type Nombre = keyof typeof especies;
const deCadaDia: Nombre[] = [
  'tulipan', 'peonia', 'margarita', 'anemona', 'rosa', 'dalia', 'amapola', 'lirio', 'cosmos', 'rosa', 'margarita', 'peonia',
  'anemona', 'tulipan', 'dalia', 'lirio', 'amapola', 'cosmos', 'peonia', 'rosa', 'anemona', 'margarita', 'dalia', 'peonia',
];

/**
 * El tono de cada día sale del de su casilla. Los verdes, que en una flor de verdad quedan raros,
 * pasan a amarillos, corales y rosas.
 */
export const tonoDia = (day: number) => {
  const h = flowerGenes(day).hue;
  const v = h > 68 && h < 178 ? (408 - ((h - 68) / 110) * 78) % 360 : h;
  // amarillo dorado, nunca verdoso
  return v > 42 && v <= 68 ? 42 + (v - 42) * 0.12 : v;
};
export const colorDia = (day: number) => `hsl(${tonoDia(day).toFixed(0)}, 82%, 72%)`;

const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL((((h % 360) + 360) % 360) / 360, s, THREE.MathUtils.clamp(l, 0, 0.97));
const suave = THREE.MathUtils.smoothstep;

/* ─────────────── Pétalos ─────────────── */

/** Perfil del pétalo: media anchura (0..1) a cada altura v. */
const perfil = (v: number, pico: number) => {
  const base = 0.14 + 0.86 * suave(v, 0, 0.6);
  const redondo = Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.55) / 0.45) ** 2.4));
  const agudo = 1 - Math.max(0, (v - 0.42) / 0.58) ** 1.55;
  return base * Math.max(0.012, THREE.MathUtils.lerp(redondo, agudo, pico));
};

/** Todos los pétalos de una flor en una sola malla; el sombreador los abre uno a uno. */
function geoPetalos(e: Especie, h: number, semilla: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const uvs: number[] = [];
  const aP: number[] = [];
  const aQ: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  const total = e.pisos.reduce((t, p) => t + p.n, 0);
  const [NU, NV] = total > 45 ? [6, 9] : total > 24 ? [8, 11] : [12, 16];
  let k = 0;
  e.pisos.forEach((p, piso) => {
    const luz = (p.luz ?? 0) + (h > 25 && h < 60 ? 0.01 : 0);
    const base = e.garganta === 'clara' ? hsl(h + 12, 0.6, 0.86) : e.garganta === 'oscura' ? hsl(h - 14, 0.75, 0.13) : hsl(h - 10, 0.82, 0.3 + luz);
    const medio = hsl(h, 0.8, 0.5 + luz);
    const punta = hsl(h + 6, 0.82, 0.68 + luz);
    for (let i = 0; i < p.n; i++, k++) {
      const j = (q: number) => azar(semilla * 7 + k * 5 + q) - 0.5;
      const largo = p.largo * (1 + j(1) * 0.1);
      const ancho = p.ancho * (1 + j(2) * 0.12);
      const ladeo = j(3) * 0.12;
      const inicio = pos.length / 3;
      const pt = (u: number, v: number): [number, number, number] => {
        const w = ancho * perfil(v, p.pico);
        const x = u * w + ladeo * v * v * largo * 0.4;
        const fleco = (p.onda ?? 0) * v ** 2.5;
        const y = v * largo - (p.muesca ?? 0) * Math.exp(-((u / 0.3) ** 2)) * suave(v, 0.8, 1) + fleco * 0.7 * Math.sin(u * 11 + k * 2.3);
        // cuenco, nervio central hundido y ondas del borde
        const z = -p.cuenco * u * u * w * 0.62 + 0.014 * Math.exp(-((u / 0.14) ** 2)) * Math.sin(Math.PI * Math.min(1, v * 1.1)) + fleco * Math.sin(u * 7 + k * 1.7 + v * 3) * (0.35 + Math.abs(u));
        return [x, y, z];
      };
      for (let b = 0; b <= NV; b++) {
        for (let a = 0; a <= NU; a++) {
          const u = (a / NU) * 2 - 1;
          const v = b / NV;
          const q = pt(u, v);
          const ex = pt(Math.min(1, u + 0.05), v);
          const mx = pt(Math.max(-1, u - 0.05), v);
          const ey = pt(u, Math.min(1, v + 0.03));
          const my = pt(u, Math.max(0, v - 0.03));
          const nx = new THREE.Vector3(ex[0] - mx[0], ex[1] - mx[1], ex[2] - mx[2]).cross(new THREE.Vector3(ey[0] - my[0], ey[1] - my[1], ey[2] - my[2])).normalize();
          pos.push(...q);
          nor.push(nx.x, nx.y, nx.z);
          uvs.push(a / NU, v);
          c.lerpColors(base, medio, suave(v, 0.04, e.garganta ? 0.4 : 0.5)).lerp(punta, suave(v, 0.5, 1) * (0.55 + 0.45 * Math.abs(u)));
          c.multiplyScalar(1 + j(4) * 0.12);
          col.push(c.r, c.g, c.b);
          aP.push((i / p.n) * Math.PI * 2 + piso * 1.13 + j(5) * 0.16, p.cerrado, p.abierto * (1 + j(6) * 0.14), p.rizo * (1 + j(7) * 0.4));
          aQ.push((p.y ?? 0) + j(8) * 0.01, p.r ?? 0.04, piso / Math.max(4, e.pisos.length));
          if (a < NU && b < NV) {
            const o = inicio + b * (NU + 1) + a;
            idx.push(o, o + 1, o + NU + 1, o + 1, o + NU + 2, o + NU + 1);
          }
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  const f = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  f('position', pos, 3);
  f('normal', nor, 3);
  f('color', col, 3);
  f('uv', uvs, 2);
  f('aP', aP, 4);
  f('aQ', aQ, 3);
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 1.3);
  return g;
}

const ABRIR = `
  attribute vec4 aP; attribute vec3 aQ; uniform float uAbre; uniform float uTiempo;
  float petK(){ float k = clamp(uAbre * 1.7 - aQ.z * .7, 0., 1.); return k*k*(3.-2.*k); }
  float petAng(float k){ return mix(aP.y, aP.z, k) + uv.y * uv.y * aP.w * k + sin(uTiempo * 1.4 + aP.x * 2.) * .014 * k; }
  vec3 petGira(vec3 p, float a){
    float c = cos(a), s = sin(a);
    p = vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c);
    return p;
  }
  vec3 petVuelta(vec3 p){ float c = cos(aP.x), s = sin(aP.x); return vec3(p.x*c + p.z*s, p.y, -p.x*s + p.z*c); }`;
const POSICION = `
  float kP = petK();
  vec3 transformed = petGira(position * mix(vec3(.62,.7,.62), vec3(1.), kP), petAng(kP));
  transformed.z += aQ.y;
  transformed = petVuelta(transformed);
  transformed.y += aQ.x;`;

/** Nervios del pétalo, en abanico. */
let _nervios: THREE.Texture | null = null;
const nervios = () => {
  if (_nervios) return _nervios;
  const el = document.createElement('canvas');
  el.width = el.height = 256;
  const c = el.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 256, 256);
  for (let i = -13; i <= 13; i++) {
    c.strokeStyle = `rgba(170,70,60,${i === 0 ? 0.26 : 0.07 + azar(i + 40) * 0.1})`;
    c.lineWidth = i === 0 ? 3.5 : 1 + azar(i + 60) * 1.4;
    c.beginPath();
    c.moveTo(128 + i * 3.5, 256);
    c.bezierCurveTo(128 + i * 7, 160, 128 + i * 10.5, 90, 128 + i * 10 + (azar(i + 20) - 0.5) * 12, 6);
    c.stroke();
  }
  _nervios = new THREE.CanvasTexture(el);
  _nervios.colorSpace = THREE.SRGBColorSpace;
  _nervios.anisotropy = 4;
  return _nervios;
};

/* ─────────────── Tallo, hojas y centro ─────────────── */

/** Pinta una geometría de un color (o de un degradado según y) y la deja lista para fundir. */
function parte(g: THREE.BufferGeometry, color: THREE.Color | ((x: number, y: number, z: number) => THREE.Color)) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) (typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  return g;
}

function geoHoja(largo: number, ancho: number, cae: number, dientes: number, onda: number, pliegue: number) {
  const g = new THREE.PlaneGeometry(1, 1, 8, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const filo = 1 + dientes * (((v * 9) % 1) - 0.5) * Math.abs(u) ** 4;
    const w = ancho * Math.sin(Math.PI * Math.min(0.995, 0.04 + v * 0.96) ** 0.72) ** 0.85 * filo;
    const a = 0.35 + cae * v;
    p.setXYZ(i, u * w, largo * (Math.sin(a) - Math.sin(0.35)) / cae + Math.abs(u) * w * pliegue, (largo * (Math.cos(0.35) - Math.cos(a))) / cae + v * largo * 0.25 + onda * Math.sin(v * 14) * Math.abs(u) ** 2);
  }
  g.computeVertexNormals();
  return g;
}

function geoTallo(e: Especie, semilla: number) {
  const j = jitterSet(semilla * 31 + 5);
  const oscuro = hsl(128, 0.38, 0.17);
  const claro = hsl(98, 0.42, 0.36);
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.12, 0), new THREE.Vector3((j[3] - 0.5) * 0.24, TALLO * 0.45, (j[4] - 0.5) * 0.2), new THREE.Vector3(0, TALLO, 0)]);
  const partes = [parte(new THREE.TubeGeometry(curva, 22, 0.026, 9), (_x, y) => oscuro.clone().lerp(claro, y / TALLO))];
  const pon = (g: THREE.BufferGeometry, y: number, giro: number) => {
    const q = curva.getPoint(THREE.MathUtils.clamp((y + 0.12) / (TALLO + 0.12), 0, 1));
    const c = parte(g, (x, yy, z) => oscuro.clone().lerp(claro, THREE.MathUtils.clamp(0.25 + Math.hypot(yy, z) * 0.9 - Math.exp(-((x / 0.012) ** 2)) * 0.3, 0, 1)));
    partes.push(c.applyMatrix4(new THREE.Matrix4().makeRotationY(giro)).translate(q.x, q.y, q.z));
  };
  const g0 = j[7] * 6;
  if (e.hoja === 'lanza') [0.02, 0.06, 0.12].forEach((y, i) => pon(geoHoja(0.95 - i * 0.14, 0.105, 0.9 + i * 0.25, 0, 0.02, 0.5), y, g0 + i * 2.2));
  if (e.hoja === 'ancha') [0.25, 0.45, 0.66].forEach((y, i) => pon(geoHoja(0.56 - i * 0.07, 0.17, 1.25, 0.12, 0.012, 0.22), y, g0 + i * 2.4));
  if (e.hoja === 'dentada')
    [0.24, 0.44, 0.68].forEach((y, i) => {
      // hoja compuesta: un foliolo en la punta y dos a los lados
      for (const l of [0, -0.62, 0.62]) pon(geoHoja(l ? 0.33 : 0.46 - i * 0.05, l ? 0.095 : 0.125, 1.15, 0.24, 0.008, 0.3), y, g0 + i * 2.4 + l);
    });
  if (e.hoja === 'fina') [0.1, 0.22, 0.36, 0.5, 0.64].forEach((y, i) => [0, 0.45, -0.45].forEach((l) => pon(geoHoja(0.4 - i * 0.03, 0.022, 1.0, 0, 0, 0.1), y, g0 + i * 2.4 + l)));
  // cáliz
  const n = e.centro === 'lirio' ? 0 : 6;
  for (let i = 0; i < n; i++) {
    const s = geoHoja(0.2, 0.055, 0.5, 0, 0, 0.2);
    partes.push(parte(s, claro).applyMatrix4(new THREE.Matrix4().makeRotationY((i / n) * Math.PI * 2)).translate(0, TALLO - 0.05, 0));
  }
  partes.push(parte(new THREE.SphereGeometry(0.062, 14, 10).scale(1, 1.1, 1), claro.clone()).translate(0, TALLO - 0.02, 0));
  return mergeGeometries(partes)!;
}

function geoCentro(tipo: Centro, h: number) {
  const p: THREE.BufferGeometry[] = [];
  const oro = hsl(43, 0.9, 0.52);
  const miel = hsl(28, 0.8, 0.32);
  const grano = (r: number) => new THREE.SphereGeometry(r, 6, 5);
  if (tipo === 'boton') {
    p.push(parte(new THREE.SphereGeometry(0.135, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), miel));
    // flósculos en espiral, como los de una margarita
    for (let i = 0; i < 120; i++) {
      const r = 0.134 * Math.sqrt((i + 0.5) / 120);
      const a = i * 2.39996;
      p.push(parte(grano(0.0125), oro.clone().lerp(miel, 1 - suave(r, 0.02, 0.1))).translate(Math.cos(a) * r, 0.084 * Math.sqrt(Math.max(0, 1 - (r / 0.135) ** 2)) + 0.004, Math.sin(a) * r));
    }
  } else if (tipo === 'estambres' || tipo === 'oscuro') {
    const negro = tipo === 'oscuro' ? hsl(h - 20, 0.35, 0.09) : oro;
    p.push(parte(new THREE.SphereGeometry(tipo === 'oscuro' ? 0.085 : 0.05, 16, 12).scale(1, 0.85, 1), tipo === 'oscuro' ? hsl(110, 0.18, 0.2) : hsl(80, 0.4, 0.45)).translate(0, 0.06, 0));
    const n = tipo === 'oscuro' ? 46 : 30;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const r = 0.1 + (i / n) * 0.1;
      const y = 0.15 - (i / n) * 0.05 + azar(i) * 0.03;
      const c = new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05), new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      p.push(parte(new THREE.TubeGeometry(c, 1, 0.0035, 4), negro));
      p.push(parte(new THREE.SphereGeometry(0.0145, 7, 5).scale(1, 0.75, 1.3), negro.clone().multiplyScalar(0.85 + azar(i + 5) * 0.4)).translate(Math.cos(a) * r, y, Math.sin(a) * r));
    }
  } else if (tipo === 'lirio') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const fuera = i === 6 ? 0.02 : 0.2;
      const alto = i === 6 ? 0.78 : 0.64;
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * fuera * 0.2, alto * 0.6, Math.sin(a) * fuera * 0.2), new THREE.Vector3(Math.cos(a) * fuera, alto, Math.sin(a) * fuera));
      p.push(parte(new THREE.TubeGeometry(c, 8, 0.0085, 6), hsl(88, 0.45, 0.68)));
      const antera = i === 6 ? new THREE.SphereGeometry(0.028, 10, 8) : new THREE.CapsuleGeometry(0.016, 0.085, 3, 8).rotateZ(Math.PI / 2).rotateY(-a);
      p.push(parte(antera, i === 6 ? hsl(95, 0.4, 0.5) : hsl(18, 0.8, 0.27)).translate(Math.cos(a) * fuera, alto, Math.sin(a) * fuera));
    }
  } else p.push(parte(grano(0.03), miel).translate(0, 0.06, 0));
  return mergeGeometries(p)!;
}

/**
 * La flor de un día. `abierta` va de 0 (bajo la nieve) a 1; `enRamo`, de 0 (plantada) a 1 (en el ramo);
 * `brillo` la resalta al elegirla.
 */
export function Flor({ day, abierta, enRamo, brillo, capullo = 0 }: { day: number; abierta: MutableRefObject<number>; enRamo?: MutableRefObject<number>; brillo?: MutableRefObject<number>; capullo?: number }) {
  const planta = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const centro = useRef<THREE.Mesh>(null);

  const f = useMemo(() => {
    const e: Especie = especies[deCadaDia[day - 1]];
    const h = tonoDia(day);
    const u = { uAbre: { value: 0 }, uTiempo: { value: 0 }, uBrillo: { value: 0 } };
    const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, map: nervios(), bumpMap: nervios(), bumpScale: 0.9, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.3, sheenRoughness: 0.5, sheenColor: hsl(h + 8, 0.7, 0.75) });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${ABRIR}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = petVuelta(petGira(normal, petAng(petK())));')
        .replace('#include <begin_vertex>', POSICION);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBrillo;')
        // el pétalo deja pasar algo de luz
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * (.2 + uBrillo * .4);');
    };
    mat.customProgramCacheKey = () => 'petalo';
    const sombra = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    sombra.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${ABRIR}`).replace('#include <begin_vertex>', POSICION);
    };
    sombra.customProgramCacheKey = () => 'petalo-sombra';
    const j = jitterSet(day * 31 + 5);
    return { e, u, mat, sombra, petalos: geoPetalos(e, h, day), tallo: geoTallo(e, day), centro: geoCentro(e.centro, h), j };
  }, [day]);

  useFrame(({ clock }) => {
    const v = abierta.current;
    const t = clock.elapsedTime;
    const r = enRamo?.current ?? 0;
    const p = planta.current!;
    p.visible = v > 0.001;
    if (!p.visible) return;
    // primero crece el tallo, con un pequeño rebote, y luego se abre
    const c = THREE.MathUtils.clamp(v / 0.5, 0, 1);
    const crece = 1 - Math.exp(-5 * c) * Math.cos(7 * c) * (1 - c);
    p.scale.setScalar(Math.max(0.02, crece));
    p.rotation.set(Math.sin(t * 0.8 + day * 2) * 0.02, 0, Math.sin(t * 1.0 + day) * 0.03 * (1 - r));
    const abre = Math.max(capullo, suave(v, 0.32, 1));
    f.u.uAbre.value = abre;
    f.u.uTiempo.value = t + day;
    f.u.uBrillo.value = brillo?.current ?? 0;
    cabeza.current!.scale.setScalar((0.72 + 0.28 * abre) * (1 - r * 0.46));
    // miran un poco hacia quien las mira
    cabeza.current!.rotation.set(f.e.inclina * (0.25 + 0.75 * abre) * (1 - r * 0.9), (f.j[6] - 0.5) * 1.1 * (1 - r), 0, 'YXZ');
    centro.current!.scale.setScalar(0.4 + 0.6 * abre);
  });

  return (
    <group ref={planta} visible={false}>
      <mesh geometry={f.tallo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.55} />
      </mesh>
      <group ref={cabeza} position-y={TALLO}>
        <mesh geometry={f.petalos} material={f.mat} customDepthMaterial={f.sombra} castShadow receiveShadow />
        <mesh ref={centro} geometry={f.centro} position-y={0.03}>
          <meshStandardMaterial vertexColors roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
