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

/** Irregularidad suave entre 0 y 1. */
const onda = (x: number, s: number) => 0.5 + 0.25 * Math.sin(x * 1.7 + s * 0.9) + 0.25 * Math.sin(s * 2.1 - x * 1.1);

export const altura = (s: number, lat: number) => {
  const d = Math.abs(lat);
  const x = curva(s) + lat;
  const loma = Math.sin(x * 0.13 + s * 0.05) + Math.sin(s * 0.09 - x * 0.07) + 1;
  // la nieve se come el borde del asfalto y hace un cordón donde la apartó el quitanieves
  const borde = suave(1.65, 2.25, d) * (0.05 + 0.12 * onda(x, s));
  const cordon = 0.34 * Math.exp(-(((d - 2.95) / 0.5) ** 2)) * (0.45 + onda(x * 2, s * 1.4));
  return cota(s) + borde + cordon + suave(3.5, 24, d) * loma * 1.5 + suave(3, 6, d) * 0.12 * Math.sin(x * 0.9 + s * 0.7);
};
export const punto = (s: number, lat: number, alto = 0): [number, number, number] => [curva(s) + lat, altura(s, lat) + alto, -s];

/** Malla en tiras a lo largo del camino, con las columnas `lats`. */
function tira(lats: number[], y: (s: number, lat: number) => number, color?: (s: number, lat: number) => THREE.Color) {
  const pos: number[] = [];
  const col: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const filas = HASTA - DESDE;
  for (let f = 0; f <= filas; f++) {
    const s = DESDE + f;
    lats.forEach((lat, c) => {
      pos.push(curva(s) + lat, y(s, lat), -s);
      uv.push((curva(s) + lat) / 5, s / 5);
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
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const nieve = new THREE.Color('#eef1fb');
const hondo = new THREE.Color('#b9c2e6');

export const geoSuelo = () => {
  const medio = [0, 1.65, 1.85, 2.05, 2.25, 2.5, 2.75, 3, 3.3, 3.7, 4.3, 5.2, 6.5, 8, 10, 12.5, 15.5, 19, 24, 30, 38, 50, 66];
  const lats = [...medio.slice(1).reverse().map((v) => -v), ...medio];
  // más azulada en las hondonadas
  return tira(lats, altura, (s, lat) => {
    const h = altura(s, lat) - (altura(s - 1.5, lat) + altura(s + 1.5, lat) + altura(s, lat - 1.5) + altura(s, lat + 1.5)) / 4;
    return nieve.clone().lerp(hondo, THREE.MathUtils.clamp(0.35 - h * 3 + (azar(Math.round(s * 7 + lat * 13)) - 0.5) * 0.12, 0, 0.9));
  });
};
export const geoAsfalto = () => {
  const g = tira([-2.2, -1.1, 0, 1.1, 2.2], (s) => cota(s) + 0.04);
  // la textura va de borde a borde
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % 5) / 4, Math.floor(i / 5) / 5);
  return g;
};

/** Rayas discontinuas del centro, en una sola malla. */
export const geoRayas = () => {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let s = DESDE; s < HASTA - 2; s += 3.2) {
    const n = pos.length / 3;
    for (const v of [s, s + 0.7, s + 1.4]) for (const l of [-0.07, 0.07]) pos.push(curva(v) + l, cota(v) + 0.07, -v);
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4, n + 3, n + 5, n + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
};
