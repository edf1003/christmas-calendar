import * as THREE from 'three';
import { azar } from '../cielo';

/**
 * La carretera avanza hacia -z. `s` es la distancia recorrida desde Madrid y `lat`
 * lo que algo se aparta del centro (negativo, izquierda).
 */
export const TRAMO = 30;
export const PARADAS = 6;
export const FIN = TRAMO * (PARADAS - 1);
const DESDE = -30;
const HASTA = FIN + 80;

const suave = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

/** Curvas de la carretera; se endereza al llegar a Burgos para ver la catedral de frente. */
export const curva = (s: number) => {
  const k = 1 - suave(FIN - 34, FIN + 8, s);
  return (4.5 * Math.sin(s * 0.075) + 2.5 * Math.sin(s * 0.031)) * k;
};
/** Altura de la carretera: el puerto de Somosierra está en la segunda parada. */
export const cota = (s: number) => 6.5 * Math.exp(-(((s - TRAMO * 2) / 17) ** 2)) + 0.35 * Math.sin(s * 0.11);
/** Giro (rotation.y) de algo que mira en el sentido de la marcha. */
export const rumbo = (s: number) => -Math.atan((curva(s + 0.5) - curva(s - 0.5)) / 1);

export const altura = (s: number, lat: number) => {
  const d = Math.abs(lat);
  const x = curva(s) + lat;
  const loma = Math.sin(x * 0.13 + s * 0.05) + Math.sin(s * 0.09 - x * 0.07) + 1;
  return cota(s) + suave(3.5, 24, d) * loma * 1.5 + suave(2.2, 3.2, d) * 0.12;
};
export const punto = (s: number, lat: number, alto = 0): [number, number, number] => [curva(s) + lat, altura(s, lat) + alto, -s];

/** Malla en tiras a lo largo del camino, con las columnas `lats`. */
function tira(lats: number[], y: (s: number, lat: number) => number, color?: (s: number, lat: number) => THREE.Color) {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const filas = Math.round((HASTA - DESDE) / 1.5);
  for (let f = 0; f <= filas; f++) {
    const s = DESDE + f * 1.5;
    lats.forEach((lat, c) => {
      pos.push(curva(s) + lat, y(s, lat), -s);
      if (color) col.push(...color(s, lat).toArray());
      if (f < filas && c < lats.length - 1) {
        const a = f * lats.length + c;
        const b = a + lats.length;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const nieve = new THREE.Color('#dfe6f7');
const sombra = new THREE.Color('#a9b3d8');

export const geoSuelo = () => {
  const medio = [0, 2.2, 3.2, 4.5, 6.5, 9, 12, 16, 21, 27, 35, 46, 62];
  const lats = [...medio.slice(1).reverse().map((v) => -v), ...medio];
  return tira(lats, altura, (s, lat) => nieve.clone().lerp(sombra, azar(Math.round(s * 7 + lat * 13)) * 0.6));
};
export const geoAsfalto = () => tira([-2.1, 0, 2.1], (s) => cota(s) + 0.04);

/** Rayas discontinuas del centro, en una sola malla. */
export const geoRayas = () => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let s = DESDE; s < HASTA - 2; s += 3.2) {
    const n = pos.length / 3;
    for (const v of [s, s + 0.75, s + 1.5]) for (const l of [-0.07, 0.07]) pos.push(curva(v) + l, cota(v) + 0.07, -v);
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4, n + 3, n + 5, n + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
};
