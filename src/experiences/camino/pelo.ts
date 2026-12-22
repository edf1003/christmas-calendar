import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { azar } from '../cielo';

type V3 = [number, number, number];

/** Centro de la cabeza (la comparten los dos personajes). */
const CABEZA = 1.82;

/**
 * Un mechón: cinta gruesa de sección ovalada que sigue una curva y se afina hacia la punta.
 * `fuera` es la dirección que mira hacia fuera de la cabeza, para que quede plano contra ella.
 */
function mechon(puntos: V3[], ancho: number, grueso: number, raiz: THREE.Color, punta: THREE.Color, afina = 0.55, pasos = 16) {
  const c = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)));
  const lados = 7;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  const b = new THREE.Vector3();
  const col1 = new THREE.Color();
  for (let i = 0; i <= pasos; i++) {
    const v = i / pasos;
    const p = c.getPoint(v);
    c.getTangent(v, t);
    n.set(p.x, 0, p.z).normalize();
    b.crossVectors(t, n).normalize();
    n.crossVectors(b, t).normalize();
    const k = (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, v * 1.4))) * Math.sqrt(Math.max(0.0009, 1 - Math.max(0, (v - (1 - afina)) / afina) ** 1.8));
    col1.lerpColors(raiz, punta, v ** 1.2);
    for (let j = 0; j < lados; j++) {
      const a = (j / lados) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * ancho * k, Math.sin(a) * grueso * k];
      pos.push(p.x + b.x * x + n.x * y, p.y + b.y * x + n.y * y, p.z + b.z * x + n.z * y);
      // surcos algo más oscuros entre mechones
      const s = 0.78 + 0.22 * Math.max(0, Math.sin(a)) + 0.1 * Math.max(0, Math.sin(a)) ** 6;
      col.push(col1.r * s, col1.g * s, col1.b * s);
      if (i < pasos) {
        const q = i * lados + j;
        const r = i * lados + ((j + 1) % lados);
        idx.push(q, r, q + lados, r, r + lados, q + lados);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Sobre la cabeza: `a` = 0 es la nuca y crece hacia los lados; `y`, la altura; `r`, el radio. */
const en = (a: number, y: number, r: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Melena larga y lisa, con algo de onda en las puntas: tres capas en la espalda y dos mechones por delante. */
export function geoMelena() {
  const raiz = new THREE.Color('#4d2c1d');
  const tonos = ['#7d4a31', '#935a3b', '#a86a45', '#6e402a'].map((c) => new THREE.Color(c));
  const partes: THREE.BufferGeometry[] = [];
  // casco de pelo por detrás: que nunca se vea la piel entre mechones
  const casco = new THREE.SphereGeometry(0.247, 32, 20, -0.25, Math.PI + 0.5, 0.35, 1.75).translate(0, CABEZA, 0);
  casco.deleteAttribute('uv');
  casco.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: casco.attributes.position.count }, () => raiz.clone().multiplyScalar(0.8).toArray()).flat(), 3));
  partes.push(casco);
  let k = 0;
  const capa = (n: number, abre: number, r: number, largo: number, ancho: number) => {
    for (let i = 0; i < n; i++, k++) {
      const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
      const a = u * abre + (azar(k) - 0.5) * 0.09;
      const l = largo * (1 - 0.14 * u * u) + (azar(k + 40) - 0.5) * 0.11;
      const onda = (azar(k + 80) - 0.5) * 0.05;
      const fin = CABEZA - l;
      partes.push(
        mechon(
          [
            en(a, CABEZA + 0.075, r - 0.012),
            en(a, CABEZA - 0.05, r + 0.014),
            en(a * 0.96, CABEZA - 0.19, r + 0.03),
            // cae por encima de la bufanda y luego se recoge hacia el centro de la espalda
            en(a * 0.83 + onda, CABEZA - 0.36, r + 0.052),
            en(a * 0.71 - onda * 0.6, CABEZA - 0.36 - (l - 0.36) * 0.5, r + 0.048),
            en(a * 0.64 + onda * 1.6, fin, r + 0.012 + azar(k + 9) * 0.035),
          ],
          ancho * (0.85 + azar(k + 20) * 0.35),
          0.021,
          raiz,
          tonos[k % 4],
          0.4,
          18,
        ),
      );
    }
  };
  capa(11, 1.5, 0.24, 0.74, 0.052);
  capa(13, 1.62, 0.25, 0.7, 0.043);
  capa(10, 1.35, 0.262, 0.62, 0.034);
  // mechones que enmarcan la cara y caen por delante del hombro
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++, k++) {
      const a = s * (1.72 + i * 0.13);
      const l = 0.6 - i * 0.05 + azar(k) * 0.06;
      partes.push(
        mechon(
          [en(a, CABEZA + 0.07, 0.235), en(a, CABEZA - 0.05, 0.257), en(a + s * 0.05, CABEZA - 0.18, 0.285), en(a + s * 0.16, CABEZA - 0.33, 0.302), en(a + s * 0.24, CABEZA - l, 0.304)],
          0.032,
          0.018,
          raiz,
          tonos[(k + 1) % 4],
          0.45,
        ),
      );
    }
  }
  return mergeGeometries(partes)!;
}

/** Pelo corto: degradado en la nuca y las sienes, patillas y unos mechones que asoman por delante del gorro. */
export function geoPeloCorto() {
  const raiz = new THREE.Color('#1c1210');
  const medio = new THREE.Color('#3a2620');
  const claro = new THREE.Color('#4d352b');
  const partes: THREE.BufferGeometry[] = [];
  let k = 300;
  // cuatro filas de nuca a patilla: cada una más corta y pegada
  for (const [y, largo, r, n] of [[0.05, 0.13, 0.243, 34], [0.0, 0.115, 0.243, 34], [-0.05, 0.095, 0.237, 30], [-0.095, 0.07, 0.224, 24]] as const) {
    for (let i = 0; i < n; i++, k++) {
      const u = (i / (n - 1)) * 2 - 1;
      const a = u * (y < -0.07 ? 1.0 : 1.72) + (azar(k) - 0.5) * 0.07;
      // hueco de la oreja
      if (y < 0.04 && Math.abs(Math.abs(a) - 1.57) < 0.19) continue;
      // en la sien el pelo termina antes que en la nuca
      const l = largo * (1 - 0.25 * Math.abs(u)) * (0.85 + azar(k + 5) * 0.35);
      const lado = (azar(k + 9) - 0.5) * 0.12;
      const baja = (h: number) => Math.sqrt(Math.max(0.02, 0.0576 - (y + h) ** 2 * 0.9));
      partes.push(mechon([en(a, CABEZA + y, Math.min(r, baja(0) + 0.008)), en(a + lado * 0.5, CABEZA + y - l * 0.5, baja(-l * 0.5) + 0.014), en(a + lado, CABEZA + y - l, baja(-l) + 0.005)], 0.021, 0.011, raiz, azar(k + 3) > 0.6 ? claro : medio, 0.7, 6));
    }
  }
  // flequillo bajo la vuelta del gorro
  for (let i = 0; i < 11; i++, k++) {
    const u = (i / 10) * 2 - 1;
    const a = Math.PI + u * 0.72;
    const l = 0.055 + azar(k) * 0.04;
    partes.push(mechon([en(a, CABEZA + 0.1, 0.226), en(a + 0.07, CABEZA + 0.08 - l * 0.5, 0.243), en(a + 0.16, CABEZA + 0.07 - l, 0.243)], 0.024, 0.013, raiz, medio, 0.7, 6));
  }
  return mergeGeometries(partes)!;
}
