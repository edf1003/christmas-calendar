import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Cielo, Copos, ritmo, type Paseo } from '../camino/Escena';
import { geoPino } from '../camino/formas';
import { Lienzo } from '../camino/Lienzo';
import { Luz, encendido, texBrillo } from '../camino/Lugares';
import { Pareja, type Paso } from '../camino/Pareja';
import { FIN as NOCHE } from '../camino/terreno';
import { granoNieve } from '../camino/texturas';
import { azar } from '../cielo';
import { Flor, TALLO, colorDia } from './Flor';
import { CLARO, RAMO, altura, curva, paradas, rumbo, sitioFlor } from './sendero';

/** Lo que la interfaz le cuenta a la escena. */
export type Estado = {
  paseo: Paseo;
  /** Momento en que se abrió la flor de cada día (0 = todavía no). */
  abre: number[];
  /** Cuándo empezó el final (0 = todavía no). */
  final: number;
};

/** Segundos que dura el final: se abre la última, vuelan las demás, amanece y se llena el prado. */
export const FINAL = { vuelo: 2.6, amanece: 5, fuegos: 10.5, fin: 14.5 };

const suave = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const seg = (t0: number) => (t0 ? (performance.now() - t0) / 1000 : 0);
const LARGO = CLARO + 60;

/* ─────────────── Suelo: nieve que se vuelve prado ─────────────── */

function Suelo({ estado }: { estado: MutableRefObject<Estado> }) {
  const onda = useMemo(() => ({ value: -5 }), []);
  const { suelo, camino, mat } = useMemo(() => {
    const g = new THREE.PlaneGeometry(130, LARGO + 40, 150, 190).rotateX(-Math.PI / 2).translate(0, 0, -(LARGO + 40) / 2 + 20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), -p.getZ(i)));
    g.computeVertexNormals();
    const grano = granoNieve();
    grano.repeat.set(26, 34);
    const m = new THREE.MeshStandardMaterial({ color: '#eff1fc', bumpMap: grano, bumpScale: 2.2, roughness: 0.92 });
    // el deshielo avanza en círculo desde el ramo
    m.onBeforeCompile = (sh) => {
      sh.uniforms.onda = onda;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vMundo; uniform float onda;
          float hz(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233))) * 43758.5453); }
          float rz(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hz(i),hz(i+vec2(1,0)),f.x), mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x), f.y); }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float dR = distance(vMundo.xz, vec2(0., ${(-RAMO.s).toFixed(1)}));
          float ru = rz(vMundo.xz * .8) * 2.4 + rz(vMundo.xz * 3.1);
          float prado = smoothstep(0., 2.6, onda - dR + ru);
          vec3 hierba = mix(vec3(.10,.27,.09), vec3(.36,.56,.17), rz(vMundo.xz * 1.7) * .65 + rz(vMundo.xz * 9.) * .35);
          diffuseColor.rgb = mix(diffuseColor.rgb, hierba, prado);`,
        );
    };
    // losas del sendero
    const c = Array.from({ length: Math.floor((RAMO.s - 3) / 0.62) }, (_, i) => {
      const s = -4 + i * 0.66;
      const lado = (azar(i) - 0.5) * 1.1;
      return { x: curva(s) + lado, s, r: 0.34 + azar(i + 5) * 0.2, g: azar(i + 8) * 6 };
    });
    return { suelo: g, camino: c, mat: m };
  }, [onda]);

  const losas = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.06, 0.12, 9), new THREE.MeshStandardMaterial({ color: '#8d86ab', roughness: 0.85, flatShading: true }), camino.length);
    const o = new THREE.Object3D();
    camino.forEach(({ x, s, r, g }, i) => {
      o.position.set(x, altura(x, s) + 0.01, -s);
      o.rotation.set((azar(i) - 0.5) * 0.06, g, (azar(i + 1) - 0.5) * 0.06);
      o.scale.set(r * 1.25, 1, r);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [camino]);

  useFrame(() => {
    const t = seg(estado.current.final);
    onda.value = t ? -5 + suave(FINAL.amanece - 1, FINAL.fin, t) * 95 : -5;
  });
  return (
    <>
      <mesh geometry={suelo} material={mat} receiveShadow />
      <primitive object={losas} />
    </>
  );
}

/** Florecillas del prado y almendros que florecen con el deshielo. */
function Prado({ estado }: { estado: MutableRefObject<Estado> }) {
  const n = 900;
  const { malla, sitios } = useMemo(() => {
    const forma = new THREE.Shape();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r = 0.1 + 0.075 * Math.abs(Math.cos(a * 2.5)) ** 0.7;
      if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ShapeGeometry(forma).rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), n);
    const c = new THREE.Color();
    const l = Array.from({ length: n }, (_, i) => {
      const a = azar(i * 2 + 1) * Math.PI * 2;
      const r = 1.6 + azar(i * 2 + 2) ** 0.75 * 26;
      const x = Math.cos(a) * r;
      const s = RAMO.s + Math.sin(a) * r;
      m.setColorAt(i, c.set(['#fff3f6', '#f7a9c4', '#ffd66b', '#c9a7f0', '#ff8a7a', '#ffffff'][Math.floor(azar(i + 70) * 6)]));
      return { x, y: altura(x, s), z: -s, r, g: azar(i + 3) * 6, k: 0.7 + azar(i + 4) * 0.9 };
    }).filter((q) => Math.abs(q.x - curva(-q.z)) > 0.75 || -q.z > RAMO.s);
    m.frustumCulled = false;
    m.count = l.length;
    return { malla: m, sitios: l };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const hecho = useRef(-1);
  useFrame(() => {
    const t = seg(estado.current.final);
    const v = suave(FINAL.amanece - 0.5, FINAL.fin + 1, t);
    if (v === hecho.current) return;
    hecho.current = v;
    malla.visible = v > 0;
    sitios.forEach(({ x, y, z, r, g, k }, i) => {
      const e = THREE.MathUtils.clamp((v * 60 - r) / 4, 0, 1);
      const rebote = e * (1 + 0.5 * Math.sin(e * Math.PI));
      o.position.set(x, y + 0.24 * e, z);
      // un poco vueltas hacia quien mira
      o.rotation.set(0.45, g * 0.2, 0);
      o.scale.setScalar(Math.max(0.0001, k * rebote * 0.72));
      o.updateMatrix();
      malla.setMatrixAt(i, o.matrix);
    });
    malla.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={malla} />;
}

function Arboles({ estado }: { estado: MutableRefObject<Estado> }) {
  const copas = useRef<THREE.Group>(null);
  const { pinos, almendros, tronco, borla } = useMemo(() => {
    const sitios: { x: number; s: number; k: number }[] = [];
    for (let i = 0; sitios.length < 130 && i < 700; i++) {
      const s = -10 + azar(i * 3 + 1) * (LARGO + 10);
      const x = curva(s) + (azar(i * 3 + 2) < 0.5 ? -1 : 1) * (6.5 + azar(i * 3 + 3) ** 1.5 * 34);
      if (Math.hypot(x, s - RAMO.s) < 17) continue;
      sitios.push({ x, s, k: 0.8 + azar(i + 50) });
    }
    const m = new THREE.InstancedMesh(geoPino(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), sitios.length);
    const o = new THREE.Object3D();
    sitios.forEach(({ x, s, k }, i) => {
      o.position.set(x, altura(x, s) - 0.15, -s);
      o.rotation.set(0, azar(i) * 6, 0);
      o.scale.set(k, k * (1 + azar(i + 9) * 0.35), k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = true;
    m.frustumCulled = false;
    // almendros alrededor del claro, sin rodearlo del todo
    const al = [[-8.2, 4, 1.15], [8.8, 8.5, 1.3], [-11, 13, 1.45], [6.2, -4.5, 0.9], [13, 1.5, 1.2], [-5.4, -7.5, 0.85]].map(([x, ds, k]) => ({ x, s: RAMO.s + ds, k }));
    const rama = (a: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), 10, r, 7);
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const t = [rama([V(0, -0.2, 0), V(0.1, 1, 0.05), V(-0.05, 2, 0)], 0.17), rama([V(0, 1.5, 0), V(0.6, 2.4, 0.1), V(1.15, 3, 0.2)], 0.09), rama([V(0, 1.7, 0), V(-0.6, 2.5, -0.2), V(-1.1, 3.2, -0.1)], 0.09), rama([V(-0.05, 1.9, 0), V(0.1, 2.9, -0.1), V(0, 3.7, 0)], 0.1)];
    const b = Array.from({ length: 26 }, (_, i) => {
      const y = 1 - (i / 25) * 1.7;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      return { p: [Math.cos(i * 2.4) * r * 1.5, 3.35 + y * 0.95, Math.sin(i * 2.4) * r * 1.4] as [number, number, number], r: 0.5 + azar(i + 2) * 0.32, c: ['#f9b8cd', '#ffd3df', '#f59ab8', '#fff0f4'][i % 4] };
    });
    return { pinos: m, almendros: al, tronco: t, borla: b };
  }, []);
  useFrame(({ clock }) => {
    const t = seg(estado.current.final);
    copas.current!.children.forEach((arbol, i) => {
      const e = suave(FINAL.amanece + 1 + i * 0.45, FINAL.amanece + 4 + i * 0.45, t);
      const flores = arbol.children[0];
      flores.visible = e > 0;
      flores.children.forEach((c, k) => c.scale.setScalar(Math.max(0.001, THREE.MathUtils.clamp(e * 1.8 - k * 0.03, 0, 1))));
      arbol.rotation.z = Math.sin(clock.elapsedTime * 0.7 + i) * 0.012;
    });
  });
  const geoBorla = useMemo(() => {
    // vértices compartidos: así la copa sale mullida y no facetada
    const ico = new THREE.IcosahedronGeometry(1, 4);
    ico.deleteAttribute('normal');
    ico.deleteAttribute('uv');
    const g = mergeVertices(ico);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = 0.84 + 0.22 * azar(Math.round((p.getX(i) * 7 + p.getY(i) * 13 + p.getZ(i) * 29) * 10));
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <primitive object={pinos} />
      <group ref={copas}>
        {almendros.map(({ x, s, k }, i) => (
          <group key={i} position={[x, altura(x, s), -s]} scale={k} rotation-y={i * 1.7}>
            <group visible={false}>
              {borla.map((b, j) => (
                <group key={j} position={b.p}>
                  <mesh geometry={geoBorla} scale={b.r} castShadow>
                    <meshStandardMaterial color={b.c} roughness={1} emissive={b.c} emissiveIntensity={0.12} />
                  </mesh>
                </group>
              ))}
            </group>
            {tronco.map((g, j) => (
              <mesh key={j} geometry={g} castShadow>
                <meshStandardMaterial color="#5a3d44" roughness={0.95} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </>
  );
}

/* ─────────────── Las 24 flores: en el jardín y luego en el ramo ─────────────── */

const ATADO = new THREE.Vector3(0, RAMO.y, -RAMO.s);

/** Hueco de cada flor en el ramo: la 24 en el centro y las demás en cúpula. */
const hueco = (day: number) => {
  const i = day === 24 ? 0 : day;
  const inclina = i === 0 ? 0 : 0.16 + Math.sqrt(i / 23) * 0.92;
  const giro = i * 2.39996;
  const dir = new THREE.Vector3(Math.sin(inclina) * Math.cos(giro), Math.cos(inclina), Math.sin(inclina) * Math.sin(giro));
  return { q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), k: i === 0 ? 1.85 : 1.78 - inclina * 0.2 };
};

function FlorDelDia({ day, estado, elegida, onElegir }: { day: number; estado: MutableRefObject<Estado>; elegida: boolean; onElegir: (d: number) => void }) {
  const grupo = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const polen = useRef<THREE.Points>(null);
  const abierta = useRef(0);
  const enfasis = useRef(0);
  const enRamo = useRef(0);
  const { sitio, meta, pts } = useMemo(() => {
    const s = sitioFlor(day);
    return { sitio: { p: new THREE.Vector3(s.x, s.y - 0.03, s.z), k: s.k }, meta: hueco(day), pts: new Float32Array(26 * 3) };
  }, [day]);
  const giroRamo = useMemo(() => new THREE.Quaternion(), []);
  const eje = useMemo(() => new THREE.Vector3(0, 1, 0), []);

  useFrame(({ clock }, dt) => {
    const e = estado.current;
    const t = seg(e.abre[day]);
    const f = seg(e.final);
    // la última espera crecida pero en capullo
    abierta.current = day === 24 ? Math.min(1, 0.4 + t / 4) : Math.min(1, t / 1.7);
    enfasis.current += ((elegida ? 1 : 0) - enfasis.current) * (1 - Math.exp(-dt * 7));
    // vuelo hacia el ramo, de una en una y en arco
    const v = f ? suave(0, 1, THREE.MathUtils.clamp((f - FINAL.vuelo - ((day * 7) % 23) * 0.13) / 2.6, 0, 1)) : 0;
    enRamo.current = v;
    const g = grupo.current!;
    g.position.lerpVectors(sitio.p, ATADO, v);
    g.position.y += Math.sin(Math.PI * v) * (6 + (day % 5) * 0.6);
    g.position.x += Math.sin(Math.PI * v) * Math.sin(day * 1.9) * 4;
    giroRamo.setFromAxisAngle(eje, clock.elapsedTime * 0.16);
    g.quaternion.identity().slerp(giroRamo.multiply(meta.q), v);
    const flota = v * Math.sin(clock.elapsedTime * 0.9) * 0.05;
    g.position.y += flota;
    g.scale.setScalar(THREE.MathUtils.lerp(sitio.k * (1 + enfasis.current * 0.22), meta.k, v));
    const capullo = day === 24 && !e.final ? 0.75 + 0.35 * Math.sin(clock.elapsedTime * 2.2) : 0;
    halo.current!.visible = (abierta.current > 0.5 || capullo > 0) && v < 0.98;
    halo.current!.scale.setScalar(0.6 + enfasis.current * 0.9 + capullo);
    // al abrirse suelta polen
    const m = polen.current!;
    const p = t / 2.4;
    m.visible = p > 0.25 && p < 1.25;
    if (m.visible) {
      const u = p - 0.25;
      for (let i = 0; i < 26; i++) {
        const a = azar(i + day) * 6.28;
        const r = 0.15 + u * (0.5 + azar(i + 30) * 0.9);
        pts.set([Math.cos(a + u) * r, TALLO + 0.1 + u * (0.6 + azar(i + 60) * 1.4), Math.sin(a + u) * r], i * 3);
      }
      m.geometry.attributes.position.needsUpdate = true;
      (m.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - u);
    }
  });

  return (
    <group ref={grupo}>
      <Flor day={day} abierta={abierta} grande={day === 24} enRamo={enRamo} />
      <group ref={halo} position-y={TALLO + 0.1}>
        <Luz p={[0, 0, 0]} color={colorDia(day)} t={2.6} o={0.26} />
      </group>
      <points ref={polen} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pts, 3]} />
        </bufferGeometry>
        <pointsMaterial map={texBrillo()} color={encendido('#ffdf90', 1.8)} size={0.13} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {/* zona de toque cómoda */}
      <mesh
        position-y={1}
        visible={false}
        onClick={(ev) => {
          ev.stopPropagation();
          onElegir(day);
        }}
      >
        <sphereGeometry args={[0.8, 8, 6]} />
      </mesh>
    </group>
  );
}

/** Papel y lazo del ramo: aparecen cuando llegan las flores. */
function Envoltorio({ estado }: { estado: MutableRefObject<Estado> }) {
  const ref = useRef<THREE.Group>(null);
  const { papel, lazo, cinta } = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.22, 0.14, 1.55, 80, 10, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 1.55 + 0.5;
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const f = 1 + 0.07 * Math.sin(a * 11) * y + 0.03 * Math.sin(a * 23 + 1) * y;
      p.setXYZ(i, p.getX(i) * f, p.getY(i) + 0.12 * Math.sin(a * 5) * y * y, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    const s = new THREE.Shape();
    s.moveTo(0, 0.05);
    s.bezierCurveTo(0.16, 0.26, 0.42, 0.3, 0.44, 0.14);
    s.bezierCurveTo(0.45, 0.04, 0.45, -0.04, 0.44, -0.14);
    s.bezierCurveTo(0.42, -0.3, 0.16, -0.26, 0, -0.05);
    const l = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 4 });
    const c = [-1, 1].map((k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.1 * k, -0.3, 0.08], [0.24 * k, -0.6, 0.02], [0.2 * k, -0.95, 0.1]].map((v) => new THREE.Vector3(...(v as [number, number, number])))), 24, 0.045, 6));
    return { papel: g, lazo: l, cinta: c };
  }, []);
  useFrame(({ clock }) => {
    const e = suave(FINAL.vuelo + 1.8, FINAL.vuelo + 4.6, seg(estado.current.final));
    ref.current!.visible = e > 0;
    ref.current!.scale.setScalar(Math.max(0.001, e * 1.3));
    ref.current!.position.y = ATADO.y + Math.sin(clock.elapsedTime * 0.9) * 0.05;
  });
  return (
    <group ref={ref} position={[0, ATADO.y, ATADO.z]} visible={false}>
      <mesh geometry={papel} position-y={0.72} castShadow>
        <meshStandardMaterial color="#fbeee6" side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
      <mesh position-y={-0.32} castShadow>
        <cylinderGeometry args={[0.15, 0.24, 0.62, 18]} />
        <meshStandardMaterial color="#4a8455" roughness={0.8} />
      </mesh>
      <group position={[0, 0.02, 0.22]}>
        {[0, Math.PI].map((a) => (
          <mesh key={a} geometry={lazo} rotation-z={a} castShadow>
            <meshStandardMaterial color="#d6384f" roughness={0.35} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {cinta.map((g, i) => (
          <mesh key={i} geometry={g} castShadow>
            <meshStandardMaterial color="#c22c44" roughness={0.35} />
          </mesh>
        ))}
        <mesh position-z={0.06}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <meshStandardMaterial color="#e84a62" roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

/* ─────────────── Fuegos artificiales y pétalos ─────────────── */

const cohetes = [
  { t: 0, x: 0, y: 19, z: -38, c: '#ff6f8b', forma: 'corazon' },
  { t: 1.3, x: -11, y: 15, z: -42, c: '#ffd27a', forma: 'esfera' },
  { t: 2.1, x: 9, y: 21, z: -44, c: '#a9c4ff', forma: 'esfera' },
  { t: 3.2, x: -5, y: 23, z: -46, c: '#ffb0d0', forma: 'esfera' },
  { t: 4.3, x: 7, y: 15, z: -38, c: '#ff6f8b', forma: 'corazon' },
  { t: 5.3, x: -13, y: 21, z: -44, c: '#b9f0c8', forma: 'esfera' },
] as const;

function Fuegos({ estado }: { estado: MutableRefObject<Estado> }) {
  const n = 170;
  const refs = useRef<THREE.Group>(null);
  const datos = useMemo(
    () =>
      cohetes.map((c, k) => ({
        pos: new Float32Array(n * 3),
        dir: Array.from({ length: n }, (_, i) => {
          if (c.forma === 'corazon') {
            const a = (i / n) * Math.PI * 2;
            const r = 0.8 + azar(i) * 0.2;
            return [((16 * Math.sin(a) ** 3) / 17) * r, ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17) * r, (azar(i + 5) - 0.5) * 0.12];
          }
          const y = 1 - (2 * (i + 0.5)) / n;
          const r = Math.sqrt(1 - y * y);
          const v = 0.75 + azar(i + k * 50) * 0.3;
          return [Math.cos(i * 2.4) * r * v, y * v, Math.sin(i * 2.4) * r * v];
        }),
      })),
    [],
  );
  useFrame(() => {
    const f = seg(estado.current.final) - FINAL.fuegos;
    refs.current!.children.forEach((o, k) => {
      const c = cohetes[k];
      const p = o as THREE.Points;
      // se repiten sin prisa
      const u = f < c.t ? -1 : ((f - c.t) % 9.5) / 2.8;
      p.visible = u >= 0 && u <= 1;
      if (!p.visible) return;
      const r = (c.forma === 'corazon' ? 5.6 : 6.4) * (1 - (1 - u) ** 3);
      const { pos, dir } = datos[k];
      dir.forEach(([x, y, z], i) => pos.set([c.x + x * r, c.y + y * r - u * u * 2.6, c.z - CLARO + z * r], i * 3));
      p.geometry.attributes.position.needsUpdate = true;
      const m = p.material as THREE.PointsMaterial;
      m.opacity = (1 - u) ** 0.8;
      m.size = 0.62 * (1.1 - u * 0.6);
    });
  });
  return (
    <group ref={refs}>
      {cohetes.map((c, k) => (
        <points key={k} frustumCulled={false} visible={false}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[datos[k].pos, 3]} />
          </bufferGeometry>
          <pointsMaterial map={texBrillo()} color={encendido(c.c, 3)} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </points>
      ))}
    </group>
  );
}

function PetalosAlAire({ estado }: { estado: MutableRefObject<Estado> }) {
  const n = 130;
  const malla = useMemo(() => {
    const f = new THREE.Shape();
    f.moveTo(0, -0.1);
    f.bezierCurveTo(0.09, -0.03, 0.08, 0.08, 0, 0.1);
    f.bezierCurveTo(-0.08, 0.08, -0.09, -0.03, 0, -0.1);
    const m = new THREE.InstancedMesh(new THREE.ShapeGeometry(f), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#ffd3df', '#f7a9c4', '#fff0f4'][i % 3]));
    m.frustumCulled = false;
    m.visible = false;
    return m;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const e = suave(FINAL.amanece + 2, FINAL.amanece + 6, seg(estado.current.final));
    malla.visible = e > 0;
    if (!e) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < n; i++) {
      const y = 9 - ((t * (0.45 + azar(i) * 0.4) + azar(i + 9) * 9) % 9);
      o.position.set((azar(i + 20) - 0.5) * 20 + Math.sin(t * 0.6 + i) * 0.9, y, -CLARO + 5 - azar(i + 40) * 22);
      o.rotation.set(t * (0.7 + azar(i + 2)) + i, t * 0.8 + i, i);
      o.scale.setScalar(e);
      o.updateMatrix();
      malla.setMatrixAt(i, o.matrix);
    }
    malla.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={malla} />;
}

/* ─────────────── Luz, cámara y pareja ─────────────── */

const alba = { arriba: new THREE.Color('#5d8fd6'), medio: new THREE.Color('#f0a7b4'), abajo: new THREE.Color('#ffd9a0') };

function Marcha({ estado, sombras }: { estado: MutableRefObject<Estado>; sombras: boolean }) {
  const pareja = useRef<THREE.Group>(null);
  const paso = useRef<Paso>({ fase: 0, marcha: 0 });
  const juntos = useRef(0);
  const antes = useRef(estado.current.paseo.a);
  const luz = useRef<THREE.DirectionalLight>(null);
  const cielo = useRef<THREE.HemisphereLight>(null);
  const sol = useRef<THREE.Group>(null);
  const farol = useRef<THREE.PointLight>(null);
  const col = useMemo(() => ({ luna: new THREE.Color('#b4c0ff'), sol: new THREE.Color('#ffd2a0'), c1: new THREE.Color('#c3caff'), c2: new THREE.Color('#fff0e2') }), []);
  const v = useMemo(() => ({ pos: new THREE.Vector3(), mira: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() }), []);

  useFrame(({ camera, size, clock }, dt) => {
    const { de, a, t0, ms } = estado.current.paseo;
    const t = ms > 0 ? (performance.now() - t0) / ms : 1;
    const s = de + (a - de) * ritmo(t);
    const andando = t < 1 ? 1 : 0;
    paso.current.fase += Math.min(Math.abs(s - antes.current), 1) * 2.25;
    antes.current = s;
    const d = Math.min(dt, 0.1);
    paso.current.marcha += (andando - paso.current.marcha) * (1 - Math.exp(-d * 4));
    const m = paso.current.marcha;
    pareja.current!.position.set(curva(s), altura(curva(s), s) + 0.06, -s);
    pareja.current!.rotation.y = rumbo(s);

    const f = seg(estado.current.final);
    const dia = suave(FINAL.amanece - 0.5, FINAL.amanece + 6, f);
    const e = suave(0.5, 6, f);
    juntos.current = suave(FINAL.fuegos - 2.5, FINAL.fuegos, f) * (0.86 + 0.14 * Math.sin(clock.elapsedTime * 0.4));

    // la luz pasa de luna a sol; el sol sale detrás del ramo
    const l = luz.current!;
    l.color.lerpColors(col.luna, col.sol, dia);
    l.intensity = THREE.MathUtils.lerp(1.6, 2.9, dia);
    l.position.set(curva(s) + 13, 15 - dia * 3, -s + 5 - dia * 2);
    l.target.position.set(curva(s), 0, -s - 8);
    l.target.updateMatrixWorld();
    cielo.current!.color.lerpColors(col.c1, col.c2, dia);
    cielo.current!.intensity = THREE.MathUtils.lerp(1.75, 2.1, dia);
    sol.current!.position.set(-20, -16 + dia * 27, -CLARO - 100);
    sol.current!.visible = f > 0;
    farol.current!.intensity = 9 * (1 - dia);
    farol.current!.position.set(curva(s) + 0.2, 2.3, -s - 1.4);

    // cámara: detrás de la pareja; en el final se aleja y sube
    const vertical = size.height > size.width;
    const libre = 1 - m;
    const atras = THREE.MathUtils.lerp(vertical ? 7.6 : 6.4, 5.8, m);
    const sc = s - atras;
    v.a.set(curva(sc) + 0.7 + Math.sin(clock.elapsedTime * 0.25) * 0.3, 3.2, -sc);
    v.mira.set(THREE.MathUtils.lerp(curva(s), curva(s + 8), 0.7), 1.25, -(s + 6));
    v.b.set(1.1 + Math.sin(clock.elapsedTime * 0.18) * 0.7, vertical ? 3.6 : 3, -CLARO + (vertical ? 9.4 : 8));
    v.pos.lerpVectors(v.a, v.b, e);
    v.mira.lerp(v.a.set(0, vertical ? 3.3 : 3.15, -RAMO.s), e);
    camera.position.copy(v.pos);
    camera.lookAt(v.mira);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = THREE.MathUtils.lerp(vertical ? 60 : 46, vertical ? 52 : 46, e);
    // deja sitio a los controles
    const q = libre * (1 - e);
    cam.setViewOffset(size.width, size.height, vertical ? 0 : size.width * 0.15 * q, vertical ? size.height * 0.16 * q : 0, size.width, size.height);
  }, -1);

  return (
    <>
      <group ref={pareja}>
        <Pareja paso={paso} juntos={juntos} maleta={false} />
      </group>
      <hemisphereLight ref={cielo} args={['#c3caff', '#a08fae', 1.75]} />
      <directionalLight ref={luz} castShadow={sombras} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-19, 19, 19, -19, 0.5, 60]} />
      </directionalLight>
      <directionalLight position={[-9, 7, -14]} intensity={0.7} color="#d3a0ff" />
      <pointLight ref={farol} color="#ffc27a" distance={9} decay={1.6} />
      <group ref={sol} visible={false}>
        <mesh>
          <circleGeometry args={[6.2, 48]} />
          <meshBasicMaterial color={encendido('#ffe2a0', 1.7)} fog={false} />
        </mesh>
        <Luz p={[0, 0, -1]} color="#ffc27a" t={78} o={0.55} niebla={false} />
      </group>
    </>
  );
}

/** Luciérnagas entre las flores, mientras es de noche. */
function Luciernagas({ estado }: { estado: MutableRefObject<Estado> }) {
  const ref = useRef<THREE.Points>(null);
  const n = 90;
  const base = useMemo(() => Array.from({ length: n }, (_, i) => [(azar(i + 1) - 0.5) * 9, 0.4 + azar(i + 100) * 2, azar(i + 200) * (RAMO.s + 6)]), []);
  const pos = useMemo(() => new Float32Array(n * 3), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    base.forEach(([x, y, s], i) => pos.set([curva(s) + x + Math.sin(t * 0.5 + i) * 0.6, y + Math.sin(t * 0.8 + i * 2) * 0.3, -s + Math.cos(t * 0.4 + i) * 0.6], i * 3));
    ref.current!.geometry.attributes.position.needsUpdate = true;
    const dia = suave(FINAL.amanece, FINAL.amanece + 4, seg(estado.current.final));
    (ref.current!.material as THREE.PointsMaterial).opacity = (0.75 + Math.sin(t * 2) * 0.15) * (1 - dia);
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial map={texBrillo()} color={encendido('#ffe08a', 1.9)} size={0.13} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function NieveQuePara({ estado }: { estado: MutableRefObject<Estado> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = seg(estado.current.final);
    ref.current!.visible = t < FINAL.amanece + 2;
  });
  return (
    <group ref={ref}>
      <Copos />
    </group>
  );
}

function Listo({ onListo }: { onListo: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    if (gl) onListo();
  }, [gl, onListo]);
  return null;
}

export function EscenaJardin({ estado, elegida, onElegir, onListo }: { estado: MutableRefObject<Estado>; elegida: number | null; onElegir: (d: number) => void; onListo: () => void }) {
  // de noche, el cielo del final del viaje a Burgos
  const noche = useRef(NOCHE * 0.62);
  return (
    <Lienzo>
      {(sombras) => (
        <>
          <Listo onListo={onListo} />
          <fog attach="fog" args={['#6a5fa6', 14, 95]} />
          <Cielo
            dist={noche}
            tinte={(c) => {
              const d = suave(FINAL.amanece - 0.5, FINAL.amanece + 6, seg(estado.current.final));
              c.arriba.lerp(alba.arriba, d);
              c.medio.lerp(alba.medio, d);
              c.abajo.lerp(alba.abajo, d);
              c.estrellas *= 1 - d;
            }}
          />
          <Marcha estado={estado} sombras={sombras} />
          <Suelo estado={estado} />
          <Prado estado={estado} />
          <Arboles estado={estado} />
          {Array.from({ length: 24 }, (_, i) => (
            <FlorDelDia key={i} day={i + 1} estado={estado} elegida={elegida === i + 1} onElegir={onElegir} />
          ))}
          <Envoltorio estado={estado} />
          <Fuegos estado={estado} />
          <PetalosAlAire estado={estado} />
          <Luciernagas estado={estado} />
          <NieveQuePara estado={estado} />
        </>
      )}
    </Lienzo>
  );
}

export { paradas };
