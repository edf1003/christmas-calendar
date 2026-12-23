import * as THREE from 'three';

/** Cinemática inversa de dos huesos, para que manos y pies lleguen justo adonde se les pide. */

const Y = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();
const polo = new THREE.Vector3();
const codo = new THREE.Vector3();

/** Coloca un hueso (malla de alto 1, centrada) entre dos puntos. */
export function hueso(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, largo: number) {
  dir.subVectors(b, a);
  const l = dir.length() || 1e-4;
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, dir.divideScalar(l));
  m.scale.set(1, l / largo, 1);
}

/** Dos huesos de largo `l` entre `a` y `b`; la articulación se dobla hacia `hacia`. */
export function articular(a: THREE.Vector3, b: THREE.Vector3, l: number, hacia: THREE.Vector3) {
  dir.subVectors(b, a);
  const d = Math.min(dir.length(), l * 2 * 0.999);
  dir.normalize();
  polo.copy(hacia).addScaledVector(dir, -hacia.dot(dir)).normalize();
  return codo.addVectors(a, b).multiplyScalar(0.5).addScaledVector(polo, Math.sqrt(Math.max(0, l * l - (d * d) / 4)));
}
