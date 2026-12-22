import * as THREE from 'three';
import { azar } from '../cielo';

/** Radio del jardín redondo, hasta las piedras. */
export const R = 4.7;
/** Lado del cuadrado que cubre la máscara de deshielo. */
export const LADO = R * 2;
/** Dónde se quedan los dos al final, mirando al ramo. */
export const MIRADOR = 6.7;

const suave = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

/** Llano alrededor del jardín y lomas a lo lejos. */
export const altura = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  return suave(10, 24, d) * (0.9 + 0.9 * Math.sin(x * 0.17 + z * 0.08) + 0.6 * Math.sin(z * 0.13 - x * 0.1)) + 0.04 * Math.sin(x * 1.1 + z * 0.8) * suave(5, 7, d);
};

/** Sitio de la flor de cada día: repartidas por el jardín sin filas ni corros. La 24, en el centro. */
export const sitioFlor = (day: number): { x: number; z: number; k: number } => {
  if (day === 24) return { x: 0, z: 0, k: 1.35 };
  const i = day - 1;
  const r = 1.35 + 2.65 * Math.sqrt((i + 0.35) / 23);
  const a = i * 2.39996 + 0.7 + (azar(day) - 0.5) * 0.3;
  return { x: Math.cos(a) * r, z: Math.sin(a) * r, k: 0.8 + azar(day + 9) * 0.24 };
};
