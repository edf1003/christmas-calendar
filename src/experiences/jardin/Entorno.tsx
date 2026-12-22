import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { torno } from '../camino/formas';
import { Luz, encendido } from '../camino/Lugares';
import { granoNieve } from '../camino/texturas';
import { azar } from '../cielo';
import { GLSL, RUIDO, type Deshielo } from './deshielo';
import { LADO, R, altura } from './lugar';

/** Cuánto ha amanecido (0 a 1); lo lee todo lo que cambia de invierno a primavera. */
export type Dia = MutableRefObject<number>;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ─────────────── Suelo ─────────────── */

export function Suelo({ d }: { d: Deshielo }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.PlaneGeometry(150, 150, 170, 170).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const grano = granoNieve();
    grano.repeat.set(34, 34);
    const m = new THREE.MeshStandardMaterial({ color: '#fff', bumpMap: grano, bumpScale: 2.4, roughness: 0.95 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.mascara = d.mascara;
      sh.uniforms.onda = d.onda;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vM;\n${GLSL}\n${RUIDO}`)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float dC = length(vM.xz);
          float n1 = fbm(vM.xz * 1.3), n2 = fbm(vM.xz * 6.);
          vec3 tierra = mix(vec3(.055,.034,.022), vec3(.15,.095,.055), n2);
          vec3 musgo = mix(vec3(.045,.10,.03), vec3(.16,.27,.07), n2);
          vec3 cesped = mix(tierra, musgo, smoothstep(.3,.55, n1 + n2 * .25));
          vec3 nieve = mix(vec3(.70,.77,.93), vec3(.93,.95,1.), smoothstep(.2,.8,n1));
          float ola = smoothstep(0., 2.6, onda - dC + n1 * 3.);
          // la tierra solo asoma donde ya se ha derretido
          float asoma = max(ola, smoothstep(.2, .6, texture2D(mascara, vM.xz / ${LADO.toFixed(2)} + .5).r));
          diffuseColor.rgb = dC < ${R.toFixed(2)} ? mix(nieve, cesped, asoma) : mix(nieve, mix(musgo, vec3(.27,.42,.12), n1), ola);`,
        );
    };
    m.customProgramCacheKey = () => 'suelo-jardin';
    return { geo: g, mat: m };
  }, [d]);
  return <mesh geometry={geo} material={mat} receiveShadow />;
}

/** Manto de nieve del jardín: tiene grosor y se hunde por donde pasa el calor. */
export function Manto({ d }: { d: Deshielo }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.RingGeometry(0.001, R + 0.08, 200, 92).rotateX(-Math.PI / 2);
    const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.72, sheen: 0.35, sheenColor: new THREE.Color('#bcd0ff'), sheenRoughness: 0.5 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.mascara = d.mascara;
      sh.uniforms.tiempo = d.tiempo;
      sh.uniforms.onda = d.onda;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D mascara; uniform float onda; varying float vG; varying vec3 vM; ${RUIDO}
          float grueso(vec2 q){
            float m = texture2D(mascara, q / ${LADO.toFixed(2)} + .5).r;
            float r = length(q);
            float g = .27 + .20 * fbm(q * .75 + 3.) + .05 * rz(q * 3.2);
            g *= 1. - .7 * smoothstep(${(R - 0.75).toFixed(2)}, ${(R + 0.05).toFixed(2)}, r);
            // al derretirse el borde queda redondeado, no cortado a cuchillo
            float q1 = clamp(1. - smoothstep(.02, .8, m), 0., 1.);
            return g * sqrt(q1) * (1. - smoothstep(0., 2., onda - r));
          }`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `float h0 = grueso(position.xz);
          float eN = .06;
          vec3 objectNormal = normalize(vec3(h0 - grueso(position.xz + vec2(eN, 0.)), eN, h0 - grueso(position.xz + vec2(0., eN))));`,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += h0; vG = h0; vM = transformed;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vG; varying vec3 vM; uniform float tiempo;\n${RUIDO}`)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          if (vG < .018) discard;
          float fino = 1. - smoothstep(.02, .19, vG);
          diffuseColor.rgb = mix(vec3(.95,.965,1.), vec3(.52,.74,.95), fino * .8) * (.95 + .07 * fbm(vM.xz * 5.));`,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .16, fino);')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          vec2 qn = vM.xz * 21.;
          normal = normalize(normal + (viewMatrix * vec4(rz(qn) - .5, 0., rz(qn + 31.) - .5, 0.)).xyz * .24);`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `// luz que atraviesa la nieve fina y destellos de cristal
          totalEmissiveRadiance += vec3(.10,.17,.30) * fino;
          vec2 cq = floor(vM.xz * 64.);
          float ch = hz(cq);
          float dest = step(.9935, ch) * pow(max(0., sin(tiempo * (1. + ch * 2.) + ch * 900. + dot(normalize(vViewPosition), vec3(40., 23., 31.)))), 12.);
          totalEmissiveRadiance += vec3(1.5,1.6,1.9) * dest * (1. - fino);`,
        );
    };
    m.customProgramCacheKey = () => 'manto';
    return { geo: g, mat: m };
  }, [d]);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow={false} frustumCulled={false} />;
}

/* ─────────────── Hierba y florecillas ─────────────── */

/** Reparto uniforme: densa dentro del jardín, y alrededor hasta `lejos` para el amanecer. */
const reparto = (n: number, dentro: number, lejos: number, semilla: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = azar(i * 2 + semilla) * Math.PI * 2;
    const u = azar(i * 2 + semilla + 1);
    const r = i < n * dentro ? Math.sqrt(u) * (R - 0.12) : R + 0.45 + u ** 1.35 * (lejos - R);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, i };
  });

export function Hierba({ d, n }: { d: Deshielo; n: number }) {
  const malla = useMemo(() => {
    // mata de tres briznas, cada una con su curva
    const brizna = (giro: number, alto: number, cae: number) => {
      const pos: number[] = [];
      const col: number[] = [];
      const nor: number[] = [];
      const idx: number[] = [];
      const [b, p] = [new THREE.Color('#568a35'), new THREE.Color('#dcf58c')];
      for (let k = 0; k <= 4; k++) {
        const v = k / 4;
        const w = 0.017 * (1 - v ** 1.6) + 0.0015;
        for (const s of [-1, 1]) {
          const x = s * w;
          const y = alto * (v - 0.18 * cae * v * v);
          const z = alto * cae * v * v * 0.62;
          pos.push(x * Math.cos(giro) + z * Math.sin(giro), y, -x * Math.sin(giro) + z * Math.cos(giro));
          // normal casi vertical: la hierba se ilumina como un manto suave
          nor.push(Math.sin(giro) * 0.3 + s * 0.2, 1, Math.cos(giro) * 0.3);
          b.clone().lerp(p, v ** 0.9).toArray(col, col.length);
        }
        if (k < 4) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      return g;
    };
    const mata = mergeGeometries([brizna(0.3, 0.34, 0.7), brizna(2.5, 0.27, 1.0), brizna(4.4, 0.22, 1.25)])!;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
    d.crecer(mat, 0.5);
    const m = new THREE.InstancedMesh(mata, mat, n);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    reparto(n, 0.42, 21, 11).forEach(({ x, z, i }) => {
      const k = 0.65 + azar(i + 3) * 0.75;
      o.position.set(x, altura(x, z) - 0.01, z);
      o.rotation.set((azar(i + 5) - 0.5) * 0.3, azar(i + 6) * 6.3, (azar(i + 7) - 0.5) * 0.3);
      o.scale.set(k * 1.15, k, k * 1.15);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setHSL(0.24 + azar(i + 8) * 0.07, 0.3, 0.8 + azar(i + 9) * 0.2));
    });
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [d, n]);
  return <primitive object={malla} />;
}

/** Florecillas silvestres entre la hierba: cinco pétalos y un botón, en una sola malla. */
export const geoFlorecilla = (petalos = 5, cuenco = 0.35, nu = 2, nv = 3) => {
  const partes: THREE.BufferGeometry[] = [];
  const pinta = (g: THREE.BufferGeometry, f: (v: number) => THREE.Color) => {
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) f(Math.hypot(p.getX(i), p.getZ(i))).toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.deleteAttribute('uv');
    return g;
  };
  for (let i = 0; i < petalos; i++) {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) * 2;
      const v = p.getY(k) + 0.5;
      const w = 0.042 * (0.2 + 0.8 * Math.sin(Math.PI * Math.min(1, v * 0.62 + 0.05))) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (v - 0.6) / 0.4) ** 2.5));
      p.setXYZ(k, u * w, v * v * 0.1 * cuenco + u * u * 0.012, 0.012 + v * 0.1);
    }
    g.computeVertexNormals();
    partes.push(pinta(g.rotateY((i / petalos) * Math.PI * 2), (r) => new THREE.Color().setScalar(0.72 + Math.min(1, r / 0.09) * 0.28)));
  }
  partes.push(pinta(new THREE.SphereGeometry(0.019, 6, 3).scale(1, 0.7, 1).translate(0, 0.008, 0), () => new THREE.Color('#ffb81f')));
  return mergeGeometries(partes)!;
};

export function Florecillas({ d, n }: { d: Deshielo; n: number }) {
  const malla = useMemo(() => {
    const tallo = new THREE.CylinderGeometry(0.004, 0.006, 0.3, 4).translate(0, 0.15, 0);
    tallo.deleteAttribute('uv');
    tallo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: tallo.attributes.position.count }, () => [0.12, 0.26, 0.07]).flat(), 3));
    const g = mergeGeometries([geoFlorecilla().rotateX(0.35).translate(0, 0.3, 0), tallo])!;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 });
    d.crecer(mat, 0.6);
    const m = new THREE.InstancedMesh(g, mat, n);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    reparto(n, 0.2, 22, 501).forEach(({ x, z, i }) => {
      const k = 0.75 + azar(i + 33) * 0.7;
      o.position.set(x, altura(x, z), z);
      o.rotation.set(0, (azar(i + 36) - 0.5) * 1.6, 0);
      o.scale.setScalar(k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(['#ffffff', '#ffe9f0', '#ffd45e', '#c7a4f2', '#ff9d8c', '#a9c6ff'][Math.floor(azar(Math.floor(i / 5) + 70) * 6)]));
    });
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [d, n]);
  return <primitive object={malla} />;
}

/* ─────────────── Piedra ─────────────── */

/** Roca redondeada por el agua, con vetas y alguna arista. */
function geoRoca(semilla: number) {
  const ico = new THREE.IcosahedronGeometry(1, 5);
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  const g = mergeVertices(ico);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const cortes = Array.from({ length: 7 }, (_, i) => new THREE.Vector3(azar(semilla * 9 + i) - 0.5, (azar(semilla * 9 + i + 20) - 0.35) * 0.9, azar(semilla * 9 + i + 40) - 0.5).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // planos que recortan la esfera: dan las caras de una piedra
    cortes.forEach((q, k) => {
      const lim = 0.68 + azar(semilla + k + 60) * 0.2;
      const e = v.dot(q) - lim;
      if (e > 0) v.addScaledVector(q, -e * 0.86);
    });
    const n = Math.sin(v.x * 5 + semilla) * Math.sin(v.y * 6 + semilla * 2) * Math.sin(v.z * 5.5) * 0.05 + Math.sin(v.x * 17 + v.y * 13) * Math.sin(v.z * 15 - v.y * 9) * 0.014;
    v.multiplyScalar(1 + n);
    p.setXYZ(i, v.x, v.y, v.z);
    c.set('#8f8aa0').lerp(new THREE.Color('#5d586f'), THREE.MathUtils.clamp(0.5 - v.y * 0.5 + n * 6, 0, 1)).lerp(new THREE.Color('#6f7a5c'), azar(Math.round(v.x * 5) + Math.round(v.z * 5) * 9) > 0.8 && v.y > -0.2 ? 0.35 : 0);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Cerco de piedras del jardín, con su nieve encima hasta que amanece. */
export function Piedras({ dia }: { dia: Dia }) {
  const nieves = useRef<THREE.Group>(null);
  const [rocas, gorros] = useMemo(() => {
    const sitios: { a: number; l: number; h: number; tipo: number; g: number; r: number }[] = [];
    for (let a = 0, i = 0; a < Math.PI * 2 - 0.05; i++) {
      const l = 0.36 + azar(i + 4) * 0.3;
      a += l / R;
      // hueco de entrada, delante
      const frente = Math.abs(a - Math.PI / 2) < 0.17;
      if (!frente) sitios.push({ a, l, h: 0.2 + azar(i + 14) * 0.16, tipo: i % 4, g: azar(i + 24) * 6, r: R + 0.12 + (azar(i + 34) - 0.5) * 0.16 });
      a += l / R;
    }
    // unas cuantas sueltas alrededor
    [[-6.6, 3.1, 0.62], [-7.1, 3.7, 0.36], [6.2, -3.6, 0.7], [6.9, -2.9, 0.4]].forEach(([x, z, l], i) => sitios.push({ a: Math.atan2(z, x), l, h: l * 0.62, tipo: i % 4, g: i * 2, r: Math.hypot(x, z) }));
    const geos = [1, 2, 3, 4].map(geoRoca);
    const casquetes = [1, 2, 3, 4].map((s) => {
      const g = geoRoca(s);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const cae = THREE.MathUtils.smoothstep(y, 0.02, 0.5);
        p.setXYZ(i, p.getX(i) * (0.94 + cae * 0.09), y < 0.05 ? 0.0 : y + cae * 0.32, p.getZ(i) * (0.94 + cae * 0.09));
      }
      g.deleteAttribute('color');
      g.computeVertexNormals();
      return g;
    });
    const o = new THREE.Object3D();
    const mk = (gs: THREE.BufferGeometry[], mat: THREE.Material) =>
      gs.map((g, t) => {
        const l = sitios.filter((s) => s.tipo === t);
        const m = new THREE.InstancedMesh(g, mat, l.length);
        l.forEach((s, i) => {
          const [x, z] = [Math.cos(s.a) * s.r, Math.sin(s.a) * s.r];
          o.position.set(x, altura(x, z) + s.h * 0.35, z);
          o.rotation.set((azar(i + t) - 0.5) * 0.25, -s.a + Math.PI / 2 + (azar(i + 9) - 0.5) * 0.5, 0);
          o.scale.set(s.l * 0.98, s.h, 0.3 + azar(i + 19) * 0.12);
          if (s.l > 0.6 || s.r > R + 1) o.scale.z = s.l * 0.8;
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
        return m;
      });
    const grano = granoNieve();
    return [
      mk(geos, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, bumpMap: grano, bumpScale: 1 })),
      mk(casquetes, new THREE.MeshPhysicalMaterial({ color: '#f1f4ff', roughness: 0.75, sheen: 0.3, sheenColor: new THREE.Color('#bcd0ff'), transparent: true })),
    ];
  }, []);
  useFrame(() => {
    const v = 1 - THREE.MathUtils.smoothstep(dia.current, 0.05, 0.4);
    nieves.current!.visible = v > 0;
    ((gorros[0].material as THREE.Material) as THREE.MeshPhysicalMaterial).opacity = v;
  });
  return (
    <>
      {rocas.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <group ref={nieves}>
        {gorros.map((m, i) => (
          <primitive key={i} object={m} />
        ))}
      </group>
    </>
  );
}

/* ─────────────── Arco con rosal, banco, farol y regadera ─────────────── */

const Hierro = () => <meshStandardMaterial color="#2c2b3a" roughness={0.38} metalness={0.75} />;

function geoRosita() {
  const partes: THREE.BufferGeometry[] = [];
  [[5, 0.085, 1.15, 0.07], [4, 0.072, 0.65, 0.05], [3, 0.058, 0.2, 0.03]].forEach(([n, l, ang, w], piso) => {
    for (let i = 0; i < n; i++) {
      const g = new THREE.PlaneGeometry(1, 1, 4, 4);
      const p = g.attributes.position;
      const c = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k) * 2;
        const v = p.getY(k) + 0.5;
        const ww = w * Math.sqrt(Math.max(0.05, 1 - Math.max(0, (v - 0.5) / 0.5) ** 2.2)) * (0.4 + 0.6 * Math.min(1, v * 2));
        const a = ang + v * v * 0.5;
        const z0 = -u * u * ww * 0.6;
        p.setXYZ(k, u * ww, v * l * Math.cos(a) - z0 * Math.sin(a) + piso * 0.008, v * l * Math.sin(a) + z0 * Math.cos(a) + 0.01);
        new THREE.Color().setScalar(0.62 + v * 0.38 - piso * 0.08).toArray(c, k * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals();
      partes.push(g.rotateY((i / n) * Math.PI * 2 + piso * 0.7));
    }
  });
  return mergeGeometries(partes)!;
}

export function Arco({ dia }: { dia: Dia }) {
  const flores = useRef<THREE.Group>(null);
  const nieve = useRef<THREE.Mesh>(null);
  const { barras, sarmientos, hojas, rosas, manto } = useMemo(() => {
    const [a, h] = [1.75, 2.7];
    const arco = (r: number, z: number) => {
      const p = [V(-r, 0, z), V(-r, h * 0.5, z), V(-r, h, z)];
      for (let i = 1; i < 12; i++) p.push(V(-Math.cos((i / 12) * Math.PI) * r, h + Math.sin((i / 12) * Math.PI) * r * 0.92, z));
      p.push(V(r, h, z), V(r, h * 0.5, z), V(r, 0, z));
      return new THREE.CatmullRomCurve3(p, false, 'centripetal');
    };
    const c1 = arco(a, 0.42);
    const c2 = arco(a, -0.42);
    const geo: THREE.BufferGeometry[] = [new THREE.TubeGeometry(c1, 110, 0.036, 10), new THREE.TubeGeometry(c2, 110, 0.036, 10)];
    for (let i = 0; i <= 24; i++) geo.push(new THREE.TubeGeometry(new THREE.LineCurve3(c1.getPointAt(i / 24), c2.getPointAt(i / 24)), 1, 0.017, 7));
    // volutas entre travesaños
    for (let i = 0; i < 24; i++) {
      const m = c1.getPointAt((i + 0.5) / 24).lerp(c2.getPointAt((i + 0.5) / 24), 0.5);
      const t = c1.getTangentAt((i + 0.5) / 24);
      const v = Array.from({ length: 13 }, (_, k) => {
        const g = (k / 12) * Math.PI * 2;
        return m.clone().addScaledVector(t, Math.cos(g) * 0.13).add(V(0, 0, Math.sin(g) * 0.22));
      });
      geo.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, true), 22, 0.011, 6, true));
    }
    [[-a, 0.42], [a, 0.42], [-a, -0.42], [a, -0.42]].forEach(([x, z]) => geo.push(new THREE.SphereGeometry(0.075, 14, 10).translate(x, 0.05, z)));
    // el rosal trepa en espiral por los dos lados
    const ramas = [0, 1, 2, 3].map((k) => {
      const v = Array.from({ length: 44 }, (_, i) => {
        const s = (i / 43) * (k < 2 ? 0.62 : 0.47);
        const u = k % 2 ? 1 - s : s;
        const p = c1.getPointAt(u).lerp(c2.getPointAt(u), 0.5 + 0.5 * Math.sin(i * 0.55 + k * 1.7));
        return p.multiplyScalar(1 + 0.018 * Math.cos(i * 0.55 + k)).add(V(0, 0, Math.sin(i * 0.9 + k) * 0.05));
      });
      return new THREE.CatmullRomCurve3(v);
    });
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const hoja = new THREE.PlaneGeometry(0.1, 0.17, 2, 4).translate(0, 0.085, 0);
    const hp = hoja.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const v = hp.getY(i) / 0.17;
      hp.setX(i, hp.getX(i) * Math.sin(Math.PI * (0.06 + v * 0.93)) * 1.1);
      hp.setZ(i, Math.abs(hp.getX(i)) * 0.5 + v * v * 0.05);
    }
    hoja.computeVertexNormals();
    const pon = (g: THREE.BufferGeometry, n: number, mat: THREE.Material, s: number, col: string[], sem: number) => {
      const m = new THREE.InstancedMesh(g, mat, n);
      for (let i = 0; i < n; i++) {
        const p = ramas[i % 4].getPointAt(0.04 + azar(i + sem) * 0.95);
        const fuera = V(p.x, Math.max(0, p.y - h) * 1.1, 0).normalize().multiplyScalar(0.4).add(V((azar(i + sem + 1) - 0.5) * 1.1, (azar(i + sem + 2) - 0.4) * 0.8, 0.25 + azar(i + sem + 3) * 0.9)).normalize();
        o.position.copy(p).addScaledVector(fuera, 0.05 + azar(i + sem + 4) * 0.12);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), fuera);
        o.rotateY(azar(i + sem + 5) * 6);
        o.scale.setScalar(s * (0.7 + azar(i + sem + 6) * 0.7));
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c.set(col[Math.floor(azar(i + sem + 7) * col.length)]));
      }
      m.castShadow = true;
      m.frustumCulled = false;
      return m;
    };
    return {
      barras: geo.map((g) => { g.deleteAttribute('uv'); return g; }),
      sarmientos: mergeGeometries(ramas.map((r, k) => new THREE.TubeGeometry(r, 120, 0.02 - k * 0.002, 7)))!,
      hojas: pon(hoja, 460, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), 1, ['#3f6f35', '#5a8a42', '#79a354', '#33602f'], 100),
      rosas: pon(geoRosita(), 130, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55 }), 1.75, ['#fff3ee', '#ffd3dc', '#f7a3b9', '#ee7f9c', '#ffe3d6'], 900),
      manto: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => c1.getPointAt(0.33 + (i / 14) * 0.34).lerp(c2.getPointAt(0.33 + (i / 14) * 0.34), 0.5).add(V(0, 0.07, 0)))), 60, 0.1, 10),
    };
  }, []);
  const hierro = useMemo(() => mergeGeometries(barras)!, [barras]);
  useFrame(() => {
    const v = dia.current;
    const [h, r] = flores.current!.children as THREE.InstancedMesh[];
    // brotan de abajo arriba: primero hojas, luego rosas
    h.count = Math.round(460 * THREE.MathUtils.smoothstep(v, 0.15, 0.75));
    r.count = Math.round(130 * THREE.MathUtils.smoothstep(v, 0.4, 1));
    nieve.current!.scale.setScalar(1);
    nieve.current!.visible = v < 0.22;
  });
  return (
    <group position={[0, 0, -R - 0.75]} scale={1.42}>
      <mesh geometry={hierro} castShadow receiveShadow>
        <Hierro />
      </mesh>
      <mesh geometry={sarmientos} castShadow>
        <meshStandardMaterial color="#6a4a3c" roughness={0.9} />
      </mesh>
      <mesh ref={nieve} geometry={manto} scale={[1, 1, 1]}>
        <meshPhysicalMaterial color="#f1f4ff" roughness={0.75} sheen={0.3} sheenColor="#bcd0ff" />
      </mesh>
      <group ref={flores}>
        <primitive object={hojas} />
        <primitive object={rosas} />
      </group>
    </group>
  );
}

/** Banco de forja y madera. */
export function Banco({ dia }: { dia: Dia }) {
  const nieve = useRef<THREE.Group>(null);
  const lateral = useMemo(() => {
    const t = (p: [number, number][], r = 0.026) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([z, y]) => V(0, y, z))), 40, r, 8);
    const espiral = Array.from({ length: 26 }, (_, i) => {
      const a = i * 0.42;
      const r = 0.012 + i * 0.0043;
      return [0.12 + Math.cos(a) * r, 0.27 + Math.sin(a) * r] as [number, number];
    });
    return mergeGeometries([
      t([[0.36, 0], [0.3, 0.16], [0.33, 0.34], [0.3, 0.47]]),
      t([[-0.34, 0], [-0.24, 0.2], [-0.22, 0.46], [-0.3, 0.8], [-0.4, 1.06]]),
      t([[0.3, 0.47], [0.05, 0.45], [-0.22, 0.46]], 0.022),
      t([[-0.27, 0.72], [0, 0.76], [0.26, 0.74], [0.36, 0.66], [0.31, 0.6]], 0.024),
      t([[0.24, 0.46], [0.27, 0.6], [0.24, 0.74]], 0.018),
      t(espiral, 0.012),
    ])!;
  }, []);
  useFrame(() => {
    const v = 1 - THREE.MathUtils.smoothstep(dia.current, 0.08, 0.42);
    nieve.current!.visible = v > 0.01;
    nieve.current!.scale.set(1, Math.max(0.01, v), 1);
  });
  const madera = <meshStandardMaterial color="#9a6241" roughness={0.62} />;
  return (
    <group position={[-6.1, 0, -1.7]} rotation-y={1.15}>
      {[-0.92, 0.92].map((x) => (
        <mesh key={x} geometry={lateral} position-x={x} castShadow>
          <Hierro />
        </mesh>
      ))}
      {[0.25, 0.12, -0.01, -0.14].map((z) => (
        <RoundedBox key={z} args={[2.06, 0.045, 0.105]} radius={0.016} position={[0, 0.49, z]} castShadow receiveShadow>
          {madera}
        </RoundedBox>
      ))}
      {[0.66, 0.79, 0.92].map((y, i) => (
        <RoundedBox key={y} args={[2.06, 0.1, 0.04]} radius={0.016} position={[0, y, -0.255 - i * 0.045]} rotation-x={-0.3} castShadow receiveShadow>
          {madera}
        </RoundedBox>
      ))}
      <group ref={nieve} position-y={0.51}>
        <RoundedBox args={[1.98, 0.17, 0.46]} radius={0.08} smoothness={5} position={[0, 0.08, 0.05]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#f1f4ff" roughness={0.75} sheen={0.3} sheenColor="#bcd0ff" />
        </RoundedBox>
      </group>
    </group>
  );
}

/** Farol colgado de un cayado, encendido mientras es de noche. */
export function Farol({ dia }: { dia: Dia }) {
  const luz = useRef<THREE.PointLight>(null);
  const cuelga = useRef<THREE.Group>(null);
  const llama = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Group>(null);
  const cayado = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 1, 0), V(0, 2, 0), V(0.03, 2.35, 0), V(0.2, 2.6, 0), V(0.45, 2.62, 0), V(0.6, 2.46, 0), V(0.58, 2.34, 0)]);
    const voluta = new THREE.CatmullRomCurve3(Array.from({ length: 18 }, (_, i) => V(0.05 + Math.cos(i * 0.5) * (0.015 + i * 0.007), 2.05 + Math.sin(i * 0.5) * (0.015 + i * 0.007), 0)));
    return mergeGeometries([new THREE.TubeGeometry(c, 90, 0.03, 10), new THREE.TubeGeometry(voluta, 50, 0.011, 7)])!;
  }, []);
  const cristal = useMemo(() => torno([[0.09, 0], [0.13, 0.03], [0.145, 0.12], [0.125, 0.24], [0.085, 0.3]], 28), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const v = 1 - dia.current;
    const pulso = 1 + Math.sin(t * 9) * 0.03 + Math.sin(t * 5.3) * 0.05;
    luz.current!.intensity = 24 * v * pulso;
    llama.current!.scale.set(1, 1 + Math.sin(t * 8) * 0.08, 1).multiplyScalar(Math.max(0.01, v));
    halo.current!.visible = v > 0.05;
    cuelga.current!.rotation.z = Math.sin(t * 0.9) * 0.05;
  });
  return (
    <group position={[4.35, 0, -3.95]} rotation-y={Math.PI + 0.6}>
      <mesh geometry={cayado} castShadow>
        <Hierro />
      </mesh>
      <group ref={cuelga} position={[0.58, 2.34, 0]}>
        <group position-y={-0.5}>
          {[0, 0.36].map((y, i) => (
            <mesh key={y} position-y={y - 0.02} castShadow>
              <cylinderGeometry args={[i ? 0.05 : 0.13, i ? 0.17 : 0.15, i ? 0.13 : 0.05, 24]} />
              <Hierro />
            </mesh>
          ))}
          <mesh position-y={0.47}>
            <torusGeometry args={[0.045, 0.01, 8, 20]} />
            <Hierro />
          </mesh>
          <mesh geometry={cristal}>
            <meshPhysicalMaterial color="#fff1d6" transparent opacity={0.22} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.148, 0.15, Math.sin((i * Math.PI) / 2) * 0.148]}>
              <cylinderGeometry args={[0.007, 0.007, 0.32, 6]} />
              <Hierro />
            </mesh>
          ))}
          <mesh position-y={0.05}>
            <cylinderGeometry args={[0.045, 0.045, 0.1, 18]} />
            <meshStandardMaterial color="#fff3dc" emissive="#ffb35a" emissiveIntensity={0.5} />
          </mesh>
          <mesh ref={llama} position-y={0.15}>
            <sphereGeometry args={[0.022, 12, 12, 0, Math.PI * 2, 0, Math.PI]} />
            <meshBasicMaterial color={encendido('#ffc06a', 4)} />
          </mesh>
          <group ref={halo}>
            <Luz p={[0, 0.14, 0]} color="#ffb35a" t={2.6} o={0.5} />
          </group>
          <pointLight ref={luz} position={[0, 0.1, 0]} color="#ffb060" distance={11} decay={1.7} />
        </group>
      </group>
    </group>
  );
}

/** Regadera de latón, olvidada junto a la entrada. */
export function Regadera() {
  const g = useMemo(() => {
    const cuerpo = torno([[0, 0], [0.25, 0], [0.27, 0.02], [0.265, 0.2], [0.24, 0.4], [0.235, 0.42], [0.2, 0.44], [0.12, 0.45]], 36);
    const tubo = (p: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, r, 10);
    return [
      cuerpo,
      tubo([V(0.2, 0.09, 0), V(0.42, 0.2, 0), V(0.58, 0.42, 0), V(0.68, 0.52, 0)], 0.034),
      new THREE.CylinderGeometry(0.1, 0.035, 0.11, 24).rotateZ(-0.95).translate(0.715, 0.555, 0),
      tubo([V(-0.22, 0.36, 0), V(-0.42, 0.42, 0), V(-0.44, 0.24, 0), V(-0.25, 0.1, 0)], 0.018),
      tubo([V(0.15, 0.43, 0), V(0.1, 0.62, 0), V(-0.08, 0.66, 0), V(-0.2, 0.42, 0)], 0.018),
      new THREE.TorusGeometry(0.268, 0.012, 8, 40).rotateX(Math.PI / 2).translate(0, 0.03, 0),
      new THREE.TorusGeometry(0.258, 0.009, 8, 40).rotateX(Math.PI / 2).translate(0, 0.27, 0),
    ];
  }, []);
  return (
    <group position={[2.35, 0.02, 5.15]} rotation-y={0.75}>
      {g.map((q, i) => (
        <mesh key={i} geometry={q} castShadow receiveShadow>
          <meshStandardMaterial color={i > 4 ? '#8f6a35' : '#c49a52'} metalness={0.85} roughness={0.32} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/** Losas que llegan hasta la entrada. */
export function Losas() {
  const malla = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = 0.42 + 0.06 * Math.sin(a * 3 + 1);
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.03, bevelSegments: 4 }).rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#bdb8c9', roughness: 0.8 }), 15);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < 15; i++) {
      o.position.set((i % 2 ? 0.34 : -0.34) + (azar(i) - 0.5) * 0.16, -0.05, 5.1 + i * 0.56);
      o.rotation.set(0, azar(i + 3) * 6, 0);
      o.scale.set(0.95 + azar(i + 5) * 0.35, 1, 0.85 + azar(i + 6) * 0.3);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setScalar(0.8 + azar(i + 7) * 0.3));
    }
    m.receiveShadow = true;
    m.castShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  return <primitive object={malla} />;
}

/* ─────────────── Árboles ─────────────── */

/** Abeto con sus ramas, una a una: caen con el peso y llevan nieve encima (`aNieve`). */
function geoAbeto(semilla: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const niv: number[] = [];
  const idx: number[] = [];
  const [oscuro, claro, brote] = [new THREE.Color('#12332c'), new THREE.Color('#2f6a4c'), new THREE.Color('#6b9d62')];
  const c = new THREE.Color();
  const alto = 4.6;
  const pisos = 15;
  let k = semilla * 100;
  for (let p = 0; p < pisos; p++) {
    const t = p / (pisos - 1);
    const y0 = 0.45 + t * (alto - 0.65);
    const n = Math.max(4, Math.round(10 - t * 6));
    for (let i = 0; i < n; i++) {
      k++;
      const largo = (1.55 * (1 - t) ** 0.85 + 0.13) * (0.82 + azar(k) * 0.34);
      const giro = (i / n) * Math.PI * 2 + p * 0.9 + azar(k + 1) * 0.5;
      const cae = 0.34 + azar(k + 2) * 0.22 - t * 0.5;
      const ancho = largo * 0.36 + 0.05;
      const base = pos.length / 3;
      const [cg, sg] = [Math.cos(giro), Math.sin(giro)];
      for (let a = 0; a <= 7; a++) {
        const v = a / 7;
        for (let b = 0; b <= 4; b++) {
          const u = b / 2 - 1;
          // contorno de rama: dientes que salen hacia la punta
          const diente = a % 2 ? 1 : 0.62;
          const w = ancho * Math.sin(Math.PI * Math.min(0.97, 0.12 + v * 0.85)) * (Math.abs(u) === 1 ? diente : 1);
          const r = v * largo + (Math.abs(u) === 1 ? 0.07 * largo * (a % 2 ? 1 : -0.4) : 0);
          const yy = y0 - cae * largo * v ** 1.25 + 0.1 * largo * v ** 4 - Math.abs(u) * w * 0.42;
          const x = u * w;
          pos.push(x * cg + r * sg, yy, -x * sg + r * cg);
          const nx = u * 0.5;
          nor.push(nx * cg + 0.45 * sg, 0.85, -nx * sg + 0.45 * cg);
          c.lerpColors(oscuro, claro, THREE.MathUtils.clamp(v * 0.9 + t * 0.2, 0, 1)).lerp(brote, v ** 3 * 0.5).multiplyScalar(0.85 + azar(k + 3) * 0.35);
          col.push(c.r, c.g, c.b);
          niv.push(THREE.MathUtils.clamp((azar(k + 4) * 0.75 + 0.45) * (1 - Math.abs(u) * 0.75) * THREE.MathUtils.smoothstep(v, 0.12, 0.5) * 1.15, 0, 1));
          if (a < 7 && b < 4) {
            const o = base + a * 5 + b;
            idx.push(o, o + 5, o + 1, o + 1, o + 5, o + 6);
          }
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aNieve', new THREE.Float32BufferAttribute(niv, 1));
  g.setIndex(idx);
  const t = new THREE.CylinderGeometry(0.03, 0.15, alto, 8).translate(0, alto / 2 - 0.1, 0);
  t.deleteAttribute('uv');
  const nt = t.attributes.position.count;
  t.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: nt }, () => [0.09, 0.05, 0.04]).flat(), 3));
  t.setAttribute('aNieve', new THREE.Float32BufferAttribute(new Array(nt).fill(0), 1));
  return mergeGeometries([g, t])!;
}

export function Pinar({ dia }: { dia: Dia }) {
  const nieve = useMemo(() => ({ value: 1 }), []);
  const mallas = useMemo(() => {
    const sitios: { x: number; z: number; k: number }[] = [];
    for (let i = 0; sitios.length < 66 && i < 700; i++) {
      const a = azar(i * 3 + 1) * Math.PI * 2;
      const r = 14.5 + azar(i * 3 + 2) ** 0.8 * 40;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      // despejado hacia la cámara, detrás del arco y hacia donde sale el sol
      if (z > 3 || (x > -27 && x < 6 && z < -10)) continue;
      sitios.push({ x, z, k: 1 + azar(i + 50) * 0.95 });
    }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uNieve = nieve;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aNieve; varying float vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvN = aNieve;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vN; uniform float uNieve;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9,.93,1.), smoothstep(.28,.62, vN * uNieve));');
    };
    const o = new THREE.Object3D();
    return [0, 1, 2].map((t) => {
      const l = sitios.filter((_, i) => i % 3 === t);
      const q = new THREE.InstancedMesh(geoAbeto(t + 1), mat, l.length);
      l.forEach(({ x, z, k }, i) => {
        o.position.set(x, altura(x, z) - 0.12, z);
        o.rotation.set((azar(i + t) - 0.5) * 0.06, azar(i * 3 + t) * 6, (azar(i + t + 4) - 0.5) * 0.06);
        o.scale.set(k, k * (0.95 + azar(i + 9) * 0.35), k);
        o.updateMatrix();
        q.setMatrixAt(i, o.matrix);
      });
      // quedan fuera de la zona con sombras
      q.frustumCulled = false;
      return q;
    });
  }, [nieve]);
  useFrame(() => {
    nieve.value = 1 - THREE.MathUtils.smoothstep(dia.current, 0.1, 0.75);
  });
  return (
    <>
      {mallas.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
}

/** Almendros: ramas de verdad y cientos de flores que se abren al amanecer. */
export function Almendros({ dia }: { dia: Dia }) {
  const ref = useRef<THREE.Group>(null);
  const arboles = useMemo(() => {
    const flor = geoFlorecilla(5, 0.9, 2, 2).scale(1.7, 1.7, 1.7);
    const matFlor = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.65, emissive: '#ffb9cc', emissiveIntensity: 0.1 });
    return ([[-8.6, -3.6, 1.15], [8.9, -6.2, 1.3], [-11.5, -11, 1.4], [7.4, 2.6, 0.95], [13.5, -1.4, 1.2]] as const).map(([x, z, k], n) => {
      const geos: THREE.BufferGeometry[] = [];
      const puntas: THREE.Vector3[] = [];
      let s = n * 97;
      // ramificación recursiva
      const rama = (de: THREE.Vector3, dir: THREE.Vector3, largo: number, r: number, nivel: number) => {
        const q = (m: number) => azar(++s) * m - m / 2;
        const medio = de.clone().addScaledVector(dir, largo * 0.5).add(V(q(0.22), q(0.12), q(0.22)).multiplyScalar(largo));
        const fin = de.clone().addScaledVector(dir, largo).add(V(q(0.2), 0, q(0.2)).multiplyScalar(largo));
        const c = new THREE.CatmullRomCurve3([de, medio, fin]);
        const g = new THREE.TubeGeometry(c, nivel ? 6 : 12, r, nivel > 2 ? 4 : 8);
        // más fina hacia la punta
        const p = g.attributes.position;
        const [tr, lados] = [nivel ? 6 : 12, nivel > 2 ? 4 : 8];
        for (let i = 0; i <= tr; i++) {
          const e = c.getPointAt(i / tr);
          for (let j = 0; j <= lados; j++) {
            const id = i * (lados + 1) + j;
            const f = 1 - (i / tr) * 0.42;
            p.setXYZ(id, e.x + (p.getX(id) - e.x) * f, e.y + (p.getY(id) - e.y) * f, e.z + (p.getZ(id) - e.z) * f);
          }
        }
        geos.push(g);
        if (nivel >= 2) for (let i = 1; i <= 3; i++) puntas.push(c.getPointAt(i / 3));
        if (nivel === 4) return;
        const hijos = nivel === 0 ? 4 : nivel === 3 ? 2 : 3;
        for (let i = 0; i < hijos; i++) {
          const a = (i / hijos) * Math.PI * 2 + azar(++s) * 1.4;
          const abre = 0.55 + azar(++s) * 0.4;
          const eje = V(Math.cos(a), 0, Math.sin(a));
          rama(fin, dir.clone().multiplyScalar(Math.cos(abre)).addScaledVector(eje, Math.sin(abre)).add(V(0, 0.16, 0)).normalize(), largo * (0.66 + azar(++s) * 0.14), r * 0.56, nivel + 1);
        }
      };
      rama(V(0, -0.15, 0), V(0.06, 1, 0.03).normalize(), 1.25, 0.15, 0);
      const total = Math.min(900, puntas.length * 4);
      const m = new THREE.InstancedMesh(flor, matFlor, total);
      const o = new THREE.Object3D();
      const c = new THREE.Color();
      for (let i = 0; i < total; i++) {
        const p = puntas[Math.floor(azar(i + n * 50) * puntas.length)];
        const d = V(azar(i * 3 + 1) - 0.5, azar(i * 3 + 2) - 0.42, azar(i * 3 + 3) - 0.5).normalize();
        o.position.copy(p).addScaledVector(d, 0.05 + azar(i + 4) * 0.16);
        o.quaternion.setFromUnitVectors(V(0, 1, 0), d);
        o.scale.setScalar(0.75 + azar(i + 6) * 0.65);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c.set(['#fff4f7', '#ffdbe5', '#fbbfd0', '#f5a3bb'][Math.floor(azar(i + 8) * 4)]));
      }
      m.count = 0;
      m.castShadow = true;
      m.frustumCulled = false;
      return { x, z, k, tronco: mergeGeometries(geos)!, m, total };
    });
  }, []);
  useFrame(() => {
    arboles.forEach((a, i) => (a.m.count = Math.round(a.total * THREE.MathUtils.smoothstep(dia.current, 0.2 + i * 0.07, 0.68 + i * 0.07))));
  });
  return (
    <group ref={ref}>
      {arboles.map((a, i) => (
        <group key={i} position={[a.x, altura(a.x, a.z), a.z]} scale={a.k} rotation-y={i * 1.7}>
          <mesh geometry={a.tronco} castShadow receiveShadow>
            <meshStandardMaterial color="#5b4148" roughness={0.92} />
          </mesh>
          <primitive object={a.m} />
        </group>
      ))}
    </group>
  );
}
