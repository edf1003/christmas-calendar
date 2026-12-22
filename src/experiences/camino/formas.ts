import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { azar } from '../cielo';

/** Pinta los vértices de una geometría según su posición. */
function pintar(g: THREE.BufferGeometry, color: (x: number, y: number, z: number, i: number) => THREE.Color) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) color(p.getX(i), p.getY(i), p.getZ(i), i).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Abeto nevado: cinco pisos de ramas con el borde irregular y nieve encima. */
export function geoPino(nevado = 0.4) {
  const verde = new THREE.Color('#4a9079');
  const oscuro = new THREE.Color('#2a5c58');
  const nieve = new THREE.Color('#eef3ff');
  const tronco = pintar(new THREE.CylinderGeometry(0.1, 0.16, 0.7, 6).toNonIndexed(), () => new THREE.Color('#4b3138')).translate(0, 0.3, 0);
  const pisos = [0, 1, 2, 3, 4].map((k) => {
    const r = 1.12 - k * 0.2;
    const h = 1.15 - k * 0.08;
    const g = new THREE.ConeGeometry(r, h, 14, 3, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const abajo = 0.5 - y / h; // 0 en la punta, 1 en el borde
      const rama = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * 14 + 14) % 14;
      const f = 1 + (rama % 2 ? 0.1 : -0.16) * abajo + (azar(rama + k * 20) - 0.5) * 0.18 * abajo;
      p.setXYZ(i, x * f, y - abajo * abajo * (rama % 2 ? 0.2 : 0.04), z * f);
    }
    const suelto = g.toNonIndexed();
    return pintar(suelto, (_x, y, _z, i) => {
      const abajo = 0.5 - y / h;
      // cada triángulo, un tono; la nieve se queda arriba de cada rama
      const t = azar(Math.floor(i / 3) + k * 90);
      const base = oscuro.clone().lerp(verde, 1 - abajo * 0.7 + (t - 0.5) * 0.3);
      return base.lerp(nieve, t < nevado && abajo < 0.72 ? 0.92 : abajo > 0.9 ? 0.25 * nevado : 0);
    }).translate(0, 0.95 + k * 0.56, 0);
  });
  const g = mergeGeometries([tronco, ...pisos])!;
  g.computeVertexNormals();
  return g;
}

/** Montaña con aristas; nieve arriba y roca abajo. */
export function geoMontana(r: number, h: number, semilla: number) {
  const g = new THREE.ConeGeometry(r, h, 40, 14, true);
  const p = g.attributes.position;
  const arista = (a: number, y: number) => {
    const v = Math.abs(Math.sin(a * 2.5 + semilla)) * 0.5 + Math.abs(Math.sin(a * 5.5 + semilla * 2 + y * 3)) * 0.32 + Math.abs(Math.sin(a * 11 + semilla * 3 - y * 7)) * 0.18;
    return 1 - v;
  };
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const t = 0.5 - y / h;
    const a = arista(Math.atan2(z, x), t);
    const f = 0.62 + a * 0.62;
    p.setXYZ(i, x * f, y + (a - 0.5) * h * 0.16 * Math.sin(Math.PI * Math.min(t * 1.2, 1)), z * f);
  }
  const suelto = g.toNonIndexed();
  const roca = new THREE.Color('#5c568c');
  const honda = new THREE.Color('#433d70');
  const nieve = new THREE.Color('#f2f5ff');
  const q = suelto.attributes.position;
  pintar(suelto, (_x, _y, _z, i) => {
    const j = Math.floor(i / 3) * 3;
    const y = (q.getY(j) + q.getY(j + 1) + q.getY(j + 2)) / 3 / h + 0.5;
    const ruido = azar(j + semilla * 100);
    return y + (ruido - 0.5) * 0.24 > 0.48 ? nieve : roca.clone().lerp(honda, ruido);
  });
  suelto.computeVertexNormals();
  return suelto.translate(0, h / 2, 0);
}

/** Casa: cuerpo con hastial, para poner encima un tejado a dos aguas. */
export function geoHastial(w: number, alto: number, tejado: number, fondo: number) {
  const f = new THREE.Shape();
  f.moveTo(-w / 2, 0);
  f.lineTo(w / 2, 0);
  f.lineTo(0, tejado);
  f.closePath();
  return new THREE.ExtrudeGeometry(f, { depth: fondo, bevelEnabled: false }).translate(0, alto, -fondo / 2);
}

/** Perfil de revolución a partir de pares [radio, altura]. */
export const torno = (perfil: [number, number][], lados = 24) => {
  const curva = new THREE.SplineCurve(perfil.map(([r, y]) => new THREE.Vector2(r, y)));
  return new THREE.LatheGeometry(curva.getPoints(perfil.length * 5).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), lados);
};
