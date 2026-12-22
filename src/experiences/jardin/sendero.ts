import * as THREE from 'three';
import { azar } from '../cielo';

/** El sendero avanza hacia -z; `s` es la distancia andada. */
export const TRAMO = 21;
/** Dónde se para la pareja: la salida, los cuatro tramos y el claro del final. */
export const paradas = [0, 1, 2, 3, 4, 5].map((i) => (i === 0 ? 0 : 7 + (i - 1) * TRAMO));
export const CLARO = paradas[5];
/** El ramo se forma aquí, delante de la pareja. */
export const RAMO = { s: CLARO + 8.5, y: 2.75 };

const suave = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

export const curva = (s: number) => 3 * Math.sin(s * 0.072) * (1 - suave(CLARO - 22, CLARO + 2, s));
export const rumbo = (s: number) => -Math.atan(curva(s + 0.5) - curva(s - 0.5));
export const altura = (x: number, s: number) => {
  const d = Math.abs(x - curva(s));
  const claro = Math.hypot(x, s - RAMO.s);
  return suave(2, 12, d) * suave(5, 14, claro) * (0.7 + 0.8 * Math.sin(x * 0.19 + s * 0.08) + 0.5 * Math.sin(s * 0.13 - x * 0.1)) + 0.05 * Math.sin(x * 1.1 + s * 0.8) * suave(1, 2, d);
};

/** Sitio de la flor de cada día. Las de un tramo quedan a la vista desde su parada; ninguna, enfrente de otra. */
export const sitioFlor = (day: number): { x: number; y: number; z: number; k: number } => {
  if (day === 24) return { x: 0, y: altura(0, RAMO.s), z: -RAMO.s, k: 1.5 };
  const t = day < 19 ? Math.floor((day - 1) / 6) : 3;
  const i = (day - 1) % 6;
  const s = paradas[t + 1] + 3.4 + i * 1.75 + azar(day) * 0.6;
  const lado = [-1, 1, 1, -1, 1, -1][(i + t) % 6];
  const x = curva(s) + lado * (1.85 + azar(day + 40) * 0.9 + i * 0.1);
  return { x, y: altura(x, s), z: -s, k: 0.95 + azar(day + 9) * 0.35 };
};
