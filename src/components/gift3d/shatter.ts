import * as THREE from 'three';

/**
 * Papel que se rompe en jirones.
 *
 * Cada triángulo de la geometría se asigna a la "semilla" más cercana; todos los
 * triángulos de una semilla forman un jirón de borde dentado que vuela junto.
 * El vuelo se calcula en el vertex shader con un único uniforme `uT` (0 → 1+),
 * así que romper el papel cuesta lo mismo que pintar un mesh normal.
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type ShardOptions = {
  pieces: number;
  seed: number;
  /** Centro desde el que salen disparados los jirones. */
  center: THREE.Vector3;
  /** Retardo por altura (los de arriba primero) o casi simultáneo. */
  mode: 'tear' | 'pop';
  /** Alto total del envoltorio, para escalonar el rasgado. */
  height: number;
  /** Fuerza de salida. */
  power?: number;
};

export function shardGeometry(source: THREE.BufferGeometry, o: ShardOptions): THREE.BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source.clone();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const triCount = pos.count / 3;
  const r = rng(o.seed);

  // semillas = centroides de triángulos al azar
  const cent = new Float32Array(triCount * 3);
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      cent[t * 3] += pos.getX(t * 3 + k) / 3;
      cent[t * 3 + 1] += pos.getY(t * 3 + k) / 3;
      cent[t * 3 + 2] += pos.getZ(t * 3 + k) / 3;
    }
  }
  const seeds: THREE.Vector3[] = [];
  for (let i = 0; i < o.pieces; i++) {
    const t = Math.floor(r() * triCount);
    seeds.push(new THREE.Vector3(cent[t * 3], cent[t * 3 + 1], cent[t * 3 + 2]));
  }

  const owner = new Uint16Array(triCount);
  const sums = seeds.map(() => ({ p: new THREE.Vector3(), n: 0 }));
  const c = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    c.set(cent[t * 3], cent[t * 3 + 1], cent[t * 3 + 2]);
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < seeds.length; i++) {
      const d = seeds[i].distanceToSquared(c);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    owner[t] = best;
    sums[best].p.add(c);
    sums[best].n++;
  }

  const power = o.power ?? 1;
  const piece = sums.map((sm) => {
    const pivot = sm.n ? sm.p.clone().divideScalar(sm.n) : new THREE.Vector3();
    const out = pivot.clone().sub(o.center);
    out.y *= 0.6;
    out.normalize();
    const dir = out
      .multiplyScalar((0.9 + r() * 1.1) * power)
      .add(new THREE.Vector3((r() - 0.5) * 0.6, 0.5 + r() * 0.9, (r() - 0.5) * 0.6).multiplyScalar(power));
    const axis = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    const angle = (2 + r() * 5) * (r() > 0.5 ? 1 : -1);
    const rel = THREE.MathUtils.clamp((pivot.y - (o.center.y - o.height / 2)) / o.height, 0, 1);
    const delay = o.mode === 'tear' ? (1 - rel) * 0.42 + r() * 0.08 : r() * 0.08;
    return { pivot, dir, axis, angle, delay };
  });

  const n = pos.count;
  const aPivot = new Float32Array(n * 3);
  const aDir = new Float32Array(n * 3);
  const aSpin = new Float32Array(n * 4);
  const aDelay = new Float32Array(n);
  for (let t = 0; t < triCount; t++) {
    const pc = piece[owner[t]];
    for (let k = 0; k < 3; k++) {
      const v = t * 3 + k;
      aPivot.set([pc.pivot.x, pc.pivot.y, pc.pivot.z], v * 3);
      aDir.set([pc.dir.x, pc.dir.y, pc.dir.z], v * 3);
      aSpin.set([pc.axis.x, pc.axis.y, pc.axis.z, pc.angle], v * 4);
      aDelay[v] = pc.delay;
    }
  }
  g.setAttribute('aPivot', new THREE.BufferAttribute(aPivot, 3));
  g.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3));
  g.setAttribute('aSpin', new THREE.BufferAttribute(aSpin, 4));
  g.setAttribute('aDelay', new THREE.BufferAttribute(aDelay, 1));
  return g;
}

/** Inyecta el vuelo de los jirones en un material estándar. Devuelve el uniforme a animar. */
export function makeShattering<M extends THREE.MeshStandardMaterial>(material: M) {
  const uT = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uT = uT;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uT;
        attribute vec3 aPivot;
        attribute vec3 aDir;
        attribute vec4 aSpin;
        attribute float aDelay;
        mat3 shardRot(vec3 a, float ang) {
          a = normalize(a);
          float s = sin(ang), c = cos(ang), oc = 1.0 - c;
          return mat3(
            oc * a.x * a.x + c,       oc * a.x * a.y + a.z * s, oc * a.z * a.x - a.y * s,
            oc * a.x * a.y - a.z * s, oc * a.y * a.y + c,       oc * a.y * a.z + a.x * s,
            oc * a.z * a.x + a.y * s, oc * a.y * a.z - a.x * s, oc * a.z * a.z + c);
        }
        float shardK() { return clamp((uT - aDelay) / 0.7, 0.0, 1.0); }`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `vec3 objectNormal = shardRot(aSpin.xyz, aSpin.w * shardK()) * vec3(normal);
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `float sk = shardK();
        float ske = 1.0 - (1.0 - sk) * (1.0 - sk);
        vec3 local = shardRot(aSpin.xyz, aSpin.w * sk) * (position - aPivot) * (1.0 - 0.75 * sk);
        vec3 transformed = aPivot + local + aDir * ske * 1.6 + vec3(0.0, -1.5 * sk * sk, 0.0);`,
      );
  };
  // cada material con shader distinto necesita su propia clave de caché
  material.customProgramCacheKey = () => 'shatter-v1';
  return uT;
}
