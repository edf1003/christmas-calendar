import { Environment, Lightformer } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject, type RefObject } from 'react';
import * as THREE from 'three';
import { Cielo, Copos } from '../camino/Escena';
import { Lienzo } from '../camino/Lienzo';
import { Luz, encendido, texBrillo } from '../camino/Lugares';
import { Pareja, type Paso } from '../camino/Pareja';
import { FIN as NOCHE } from '../camino/terreno';
import { azar } from '../cielo';
import { Deshielo } from './deshielo';
import { Almendros, Arco, Banco, Farol, Florecillas, Hierba, Losas, Manto, Piedras, Pinar, Regadera, Suelo, type Dia } from './Entorno';
import { Flor, TALLO, colorDia } from './Flor';
import { MIRADOR, R, altura, sitioFlor } from './lugar';

/** Lo que la interfaz le cuenta a la escena. */
export type Estado = {
  /** Momento en que brotó la flor de cada día (0 = todavía bajo la nieve). */
  abre: number[];
  /** Cuándo se pidió derretir lo que queda (0 = no). */
  templa: number;
  /** Cuándo empezó el final (0 = todavía no). */
  final: number;
};

/** Segundos del final: se abre la última, vuelan las demás, amanece, llegan los dos y hay fuegos. */
export const FINAL = { vuelo: 2.6, amanece: 4.6, llegan: 5.2, juntos: 11.2, fuegos: 12, fin: 16 };

const suave = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const seg = (t0: number) => (t0 ? (performance.now() - t0) / 1000 : 0);
const RAMO = 2.35;
type E = MutableRefObject<Estado>;

/* ─────────────── El dedo que calienta ─────────────── */

function Dedo({ d, estado, onBrota }: { d: Deshielo; estado: E; onBrota: (day: number) => void }) {
  const luz = useRef<THREE.PointLight>(null);
  const brasa = useRef<THREE.Group>(null);
  const vapor = useRef<THREE.Points>(null);
  const ultimo = useRef<THREE.Vector3 | null>(null);
  const calor = useRef<number[]>(Array(25).fill(0));
  const fuerza = useRef(0);
  const particulas = useMemo(() => ({ p: new Float32Array(70 * 3).fill(-50), v: Array.from({ length: 70 }, () => ({ vida: 0, x: 0, z: 0 })), i: 0 }), []);
  const { gl } = useThree();

  // que el gesto no mueva la página en el móvil
  useEffect(() => {
    gl.domElement.style.touchAction = 'none';
  }, [gl]);

  const calentar = (p: THREE.Vector3) => {
    if (estado.current.final) return;
    const a = ultimo.current ?? p;
    const tramo = a.distanceTo(p);
    const pasos = tramo > 3 ? 1 : Math.max(1, Math.ceil(tramo / 0.16));
    for (let k = 1; k <= pasos; k++) {
      const x = THREE.MathUtils.lerp(tramo > 3 ? p.x : a.x, p.x, k / pasos);
      const z = THREE.MathUtils.lerp(tramo > 3 ? p.z : a.z, p.z, k / pasos);
      if (Math.hypot(x, z) > R + 0.3) continue;
      d.calentar(x, z, 0.95, 0.34);
      for (let day = 1; day <= 23; day++) {
        if (estado.current.abre[day]) continue;
        const s = sitioFlor(day);
        const cerca = Math.hypot(s.x - x, s.z - z);
        if (cerca < 0.72) calor.current[day] += (1 - cerca / 0.72) * 0.55;
        if (calor.current[day] >= 1) onBrota(day);
      }
      const q = particulas.v[(particulas.i = (particulas.i + 1) % 70)];
      Object.assign(q, { vida: 1, x: x + (azar(particulas.i + x) - 0.5) * 0.5, z: z + (azar(particulas.i + z) - 0.5) * 0.5 });
    }
    ultimo.current = p.clone();
    fuerza.current = 1;
    luz.current!.position.set(p.x, 0.95, p.z);
    brasa.current!.position.set(p.x, 0.42, p.z);
  };

  useFrame((_, dt) => {
    const k = Math.min(dt, 0.05);
    fuerza.current *= Math.exp(-k * 2.6);
    luz.current!.intensity = 9 * fuerza.current;
    brasa.current!.visible = fuerza.current > 0.03;
    brasa.current!.scale.setScalar(0.5 + fuerza.current * 0.8);
    particulas.v.forEach((q, i) => {
      if (q.vida <= 0) return particulas.p.set([0, -50, 0], i * 3);
      q.vida -= k * 0.75;
      const u = 1 - q.vida;
      particulas.p.set([q.x + Math.sin(u * 5 + i) * 0.12, 0.3 + u * 1.15, q.z], i * 3);
    });
    vapor.current!.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <>
      <mesh
        position-y={0.2}
        rotation-x={-Math.PI / 2}
        visible={false}
        onPointerDown={(e) => {
          ultimo.current = null;
          calentar(e.point);
        }}
        onPointerMove={(e) => calentar(e.point)}
        onPointerOut={() => (ultimo.current = null)}
      >
        <circleGeometry args={[R + 1.2, 40]} />
      </mesh>
      <pointLight ref={luz} color="#ffb25e" intensity={0} distance={4.2} decay={1.4} />
      <group ref={brasa} visible={false}>
        <Luz p={[0, 0, 0]} color="#ffb45e" t={2.6} o={0.5} />
      </group>
      <points ref={vapor} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particulas.p, 3]} />
        </bufferGeometry>
        <pointsMaterial map={texBrillo()} color="#ffe3bd" size={0.24} transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </>
  );
}

/** Lleva el reloj del jardín: viento, deshielo general y ola del amanecer. */
function Reloj({ d, estado, dia }: { d: Deshielo; estado: E; dia: Dia }) {
  const { scene } = useThree();
  const lleno = useRef(0);
  useFrame(({ clock }, dt) => {
    d.tiempo.value = clock.elapsedTime;
    const { templa, final } = estado.current;
    if (templa && lleno.current < 3.2) {
      lleno.current += dt;
      d.templar(Math.min(0.6, dt * 0.8));
    }
    const f = seg(final);
    dia.current = suave(FINAL.amanece, FINAL.amanece + 7, f);
    d.onda.value = f ? R + suave(FINAL.amanece - 0.4, FINAL.fuegos, f) * 46 : 0;
    scene.environmentIntensity = 0.42 + dia.current * 0.4;
  }, -2);
  return null;
}

/* ─────────────── Las flores: en el jardín y luego en el ramo ─────────────── */

const ATADO = new THREE.Vector3(0, RAMO, 0);

/** Hueco de cada flor en el ramo: la 24 en el centro y las demás en cúpula. */
const hueco = (day: number) => {
  // barajadas, para que no se junten los colores parecidos
  const i = day === 24 ? 0 : ((day * 9) % 23) + 1;
  const inclina = i === 0 ? 0 : 0.24 + Math.sqrt(i / 23) * 0.74;
  const giro = i * 2.39996;
  const dir = new THREE.Vector3(Math.sin(inclina) * Math.cos(giro), Math.cos(inclina), Math.sin(inclina) * Math.sin(giro));
  return { q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), k: i === 0 ? 1.92 : 1.9 - inclina * 0.16 - (i % 3) * 0.07 };
};

function FlorDelDia({ day, estado, elegida, onElegir }: { day: number; estado: E; elegida: boolean; onElegir: (d: number) => void }) {
  const grupo = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Group>(null);
  const polen = useRef<THREE.Points>(null);
  const abierta = useRef(0);
  const enRamo = useRef(0);
  const brillo = useRef(0);
  const ultima = day === 24;
  const { sitio, meta, pts } = useMemo(() => {
    const s = sitioFlor(day);
    return { sitio: { p: new THREE.Vector3(s.x, 0, s.z), k: s.k }, meta: hueco(day), pts: new Float32Array(30 * 3) };
  }, [day]);
  const giro = useMemo(() => ({ q: new THREE.Quaternion(), eje: new THREE.Vector3(0, 1, 0), i: new THREE.Quaternion() }), []);

  useFrame(({ clock }, dt) => {
    const e = estado.current;
    const t = seg(e.abre[day]);
    const f = seg(e.final);
    // la última espera crecida, pero en capullo
    abierta.current = ultima ? Math.min(1, 0.5 + t / 4.4) : Math.min(1, t / 2.6);
    brillo.current += ((elegida ? 1 : 0) - brillo.current) * (1 - Math.exp(-dt * 7));
    // vuelo hacia el ramo, de una en una y en arco
    const v = f ? suave(0, 1, THREE.MathUtils.clamp((f - FINAL.vuelo - ((day * 7) % 23) * 0.12) / 2.8, 0, 1)) : 0;
    enRamo.current = v;
    const g = grupo.current!;
    g.position.lerpVectors(sitio.p, ATADO, v);
    g.position.y += Math.sin(Math.PI * v) * (1.6 + (day % 5) * 0.35) + v * Math.sin(clock.elapsedTime * 0.9) * 0.05;
    giro.q.setFromAxisAngle(giro.eje, clock.elapsedTime * 0.14).multiply(meta.q);
    g.quaternion.copy(giro.i).slerp(giro.q, v);
    g.scale.setScalar(THREE.MathUtils.lerp(sitio.k * (1 + brillo.current * 0.14), meta.k, v));
    // un resplandor de su color dice dónde duerme cada una
    const duerme = t === 0 && !f;
    halo.current!.visible = duerme || (ultima && !f);
    halo.current!.position.y = ultima ? TALLO + 0.25 : 0.56;
    halo.current!.scale.setScalar((ultima ? 1 : 0.8) + 0.18 * Math.sin(clock.elapsedTime * 1.7 + day * 1.3));
    const m = polen.current!;
    const p = t / 2.6;
    m.visible = p > 0.3 && p < 1.3;
    if (m.visible) {
      const u = p - 0.3;
      for (let i = 0; i < 30; i++) {
        const a = azar(i + day) * 6.28;
        const r = 0.15 + u * (0.4 + azar(i + 30) * 0.8);
        pts.set([Math.cos(a + u) * r, TALLO + 0.1 + u * (0.5 + azar(i + 60) * 1.3), Math.sin(a + u) * r], i * 3);
      }
      m.geometry.attributes.position.needsUpdate = true;
      (m.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - u);
    }
  });

  return (
    <group ref={grupo}>
      <Flor day={day} abierta={abierta} enRamo={enRamo} brillo={brillo} capullo={ultima ? 0.06 : 0} />
      <group ref={halo}>
        {ultima ? (
          <Luz p={[0, 0, 0]} color={colorDia(day)} t={1.7} o={0.4} />
        ) : (
          <mesh rotation-x={-Math.PI / 2}>
            <planeGeometry args={[1.5, 1.5]} />
            <meshBasicMaterial map={texBrillo()} color={colorDia(day).replace('82%, 72%', '92%, 62%')} transparent opacity={0.75} depthWrite={false} />
          </mesh>
        )}
      </group>
      <points ref={polen} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pts, 3]} />
        </bufferGeometry>
        <pointsMaterial map={texBrillo()} color={encendido('#ffdf90', 1.8)} size={0.09} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      {/* zona de toque; solo cuenta un toque, no un arrastre */}
      <mesh position-y={TALLO} visible={false} onClick={(ev) => ev.delta < 8 && onElegir(day)}>
        <sphereGeometry args={[0.62, 8, 6]} />
      </mesh>
    </group>
  );
}

/** Papel y lazo del ramo: aparecen cuando llegan las flores. */
function Envoltorio({ estado }: { estado: E }) {
  const ref = useRef<THREE.Group>(null);
  const { papel, lazo, cinta } = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.72, 0.13, 0.86, 96, 10, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 0.86 + 0.5;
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
    const e = suave(FINAL.vuelo + 2, FINAL.vuelo + 5, seg(estado.current.final));
    ref.current!.visible = e > 0;
    ref.current!.scale.setScalar(Math.max(0.001, e * 1.3));
    ref.current!.position.y = ATADO.y + Math.sin(clock.elapsedTime * 0.9) * 0.05;
  });
  return (
    <group ref={ref} position={ATADO} visible={false}>
      <mesh geometry={papel} position-y={0.4} castShadow>
        <meshStandardMaterial color="#fff4ec" side={THREE.DoubleSide} roughness={0.7} />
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

function Fuegos({ estado }: { estado: E }) {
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
      p.visible = u >= 0.035 && u <= 1;
      if (!p.visible) return;
      const r = (c.forma === 'corazon' ? 5.6 : 6.4) * (1 - (1 - u) ** 3);
      const { pos, dir } = datos[k];
      dir.forEach(([x, y, z], i) => pos.set([c.x + x * r, c.y + y * r - u * u * 2.6, c.z + z * r], i * 3));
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

function PetalosAlAire({ estado }: { estado: E }) {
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
      o.position.set((azar(i + 20) - 0.5) * 20 + Math.sin(t * 0.6 + i) * 0.9, y, 11 - azar(i + 40) * 24);
      o.rotation.set(t * (0.7 + azar(i + 2)) + i, t * 0.8 + i, i);
      o.scale.setScalar(e);
      o.updateMatrix();
      malla.setMatrixAt(i, o.matrix);
    }
    malla.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={malla} />;
}

/* ─────────────── Los dos llegan al amanecer ─────────────── */

function Llegada({ estado }: { estado: E }) {
  const ref = useRef<THREE.Group>(null);
  const paso = useRef<Paso>({ fase: 0, marcha: 0 });
  const juntos = useRef(0);
  const antes = useRef(0);
  const ruta = useMemo(() => new THREE.CatmullRomCurve3([[-10.5, 0, 7.2], [-6.5, 0, 8.3], [-3, 0, 8.6], [-0.7, 0, 7.9], [0, 0, MIRADOR]].map((v) => new THREE.Vector3(...(v as [number, number, number])))), []);
  const largo = useMemo(() => ruta.getLength(), [ruta]);
  useFrame(({ clock }, dt) => {
    const f = seg(estado.current.final);
    const g = ref.current!;
    g.visible = f > FINAL.llegan;
    if (!g.visible) return;
    const t = THREE.MathUtils.clamp((f - FINAL.llegan) / (FINAL.juntos - FINAL.llegan - 0.4), 0, 1);
    const e = t * (1.3 - 0.3 * t);
    const p = ruta.getPointAt(Math.min(1, e));
    const q = ruta.getTangentAt(Math.min(1, e));
    g.position.set(p.x, altura(p.x, p.z) + 0.03, p.z);
    // al final quedan mirando al ramo
    g.rotation.y = Math.atan2(-q.x, -q.z) * (1 - suave(0.86, 1, t));
    paso.current.fase += Math.abs(e - antes.current) * largo * 2.25;
    antes.current = e;
    paso.current.marcha += ((t < 1 ? 1 : 0) - paso.current.marcha) * (1 - Math.exp(-Math.min(dt, 0.1) * 5));
    juntos.current = suave(FINAL.juntos, FINAL.juntos + 1.8, f) * (0.88 + 0.12 * Math.sin(clock.elapsedTime * 0.4));
  });
  return (
    <group ref={ref} visible={false}>
      <Pareja paso={paso} juntos={juntos} maleta={false} />
    </group>
  );
}

/* ─────────────── Luz y cámara ─────────────── */

const alba = { arriba: new THREE.Color('#5d8fd6'), medio: new THREE.Color('#f0a7b4'), abajo: new THREE.Color('#ffd9a0') };

function Iluminacion({ dia, sombras, estado }: { dia: Dia; sombras: boolean; estado: E }) {
  const luz = useRef<THREE.DirectionalLight>(null);
  const cielo = useRef<THREE.HemisphereLight>(null);
  const contra = useRef<THREE.DirectionalLight>(null);
  const sol = useRef<THREE.Group>(null);
  const c = useMemo(() => ({ luna: new THREE.Color('#c0ccff'), sol: new THREE.Color('#ffd0a0'), c1: new THREE.Color('#aab6ff'), c2: new THREE.Color('#fff0e2'), k1: new THREE.Color('#8f9dff'), k2: new THREE.Color('#ffb98a') }), []);
  useFrame(() => {
    const v = dia.current;
    luz.current!.color.lerpColors(c.luna, c.sol, v);
    luz.current!.intensity = THREE.MathUtils.lerp(2.3, 3, v);
    luz.current!.position.set(THREE.MathUtils.lerp(-7, 9, v), 12, THREE.MathUtils.lerp(5, 9, v));
    cielo.current!.color.lerpColors(c.c1, c.c2, v);
    cielo.current!.intensity = THREE.MathUtils.lerp(0.72, 1.4, v);
    contra.current!.color.lerpColors(c.k1, c.k2, v);
    contra.current!.intensity = THREE.MathUtils.lerp(1.1, 1.9, v);
    sol.current!.visible = estado.current.final > 0;
    sol.current!.position.set(-19, -15 + v * 26, -105);
  });
  return (
    <>
      <Environment resolution={64} frames={1} environmentIntensity={0.4}>
        <color attach="background" args={['#5a5f9a']} />
        <Lightformer intensity={2.2} color="#ffe6cc" position={[4, 5, 4]} scale={[5, 3, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1.4} color="#b9c8ff" position={[-5, 4, -3]} scale={[6, 4, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={0.7} color="#ffb7c8" position={[0, 1, -6]} scale={[10, 2, 1]} target={[0, 0, 0]} />
      </Environment>
      <hemisphereLight ref={cielo} args={['#aab6ff', '#6d6480', 1]} />
      <directionalLight ref={luz} castShadow={sombras} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.025} shadow-radius={4}>
        <orthographicCamera attach="shadow-camera" args={[-12, 12, 12, -12, 0.5, 40]} />
      </directionalLight>
      <directionalLight ref={contra} position={[-6, 6, -11]} />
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

/** Mira el jardín desde arriba, encajado en el hueco que dejan los controles; en el final baja al suelo. */
function Camara({ estado, hueco }: { estado: E; hueco: RefObject<HTMLElement> }) {
  const l = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const puntero = useRef({ x: 0, y: 0 });
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), ma: new THREE.Vector3(0, 0.25, 0), mb: new THREE.Vector3(), m: new THREE.Vector3() }), []);
  useFrame(({ camera, size, clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    const r = hueco.current?.getBoundingClientRect();
    const h = l.current;
    if (r && r.width > 0 && r.height > 40) {
      const k = h.w ? 1 - Math.exp(-Math.min(dt, 0.1) * 5) : 1;
      h.x += (r.left + r.width / 2 - h.x) * k;
      h.y += (r.top + r.height / 2 - h.y) * k;
      h.w += (r.width - h.w) * k;
      h.h += (r.height - h.h) * k;
    }
    const e = suave(0.3, 7.5, seg(estado.current.final));
    const vertical = size.height > size.width;
    const fov = THREE.MathUtils.lerp(34, vertical ? 52 : 44, e);
    // que el círculo de piedras quepa entero
    const u = Math.max(9.9 / Math.max(1, h.w), 9.6 / Math.max(1, h.h));
    const dist = (u * size.height) / (2 * Math.tan(THREE.MathUtils.degToRad(17)));
    puntero.current.x += (pointer.x - puntero.current.x) * 0.03;
    puntero.current.y += (pointer.y - puntero.current.y) * 0.03;
    const giro = Math.sin(t * 0.16) * 0.05 + puntero.current.x * 0.06;
    const alza = 0.92 - puntero.current.y * 0.03;
    v.a.set(Math.sin(giro) * Math.cos(alza), Math.sin(alza), Math.cos(giro) * Math.cos(alza)).multiplyScalar(dist).add(v.ma);
    v.b.set(1.2 + Math.sin(t * 0.18) * 0.7, vertical ? 3.3 : 2.8, vertical ? 15.4 : 14.2);
    v.mb.set(0, vertical ? 2.35 : 2.3, 0);
    camera.position.lerpVectors(v.a, v.b, e);
    camera.position.y += Math.sin(Math.PI * e) * 0.6;
    v.m.lerpVectors(v.ma, v.mb, e);
    camera.lookAt(v.m);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = fov;
    const q = 1 - e;
    cam.setViewOffset(size.width, size.height, (size.width / 2 - h.x) * q, (size.height / 2 - h.y) * q, size.width, size.height);
  }, -1);
  return null;
}

function NieveQuePara({ dia }: { dia: Dia }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    ref.current!.visible = dia.current < 0.25;
  });
  return (
    <group ref={ref}>
      <Copos />
    </group>
  );
}

function Listo({ onListo }: { onListo: () => void }) {
  const n = useRef(0);
  // un par de fotogramas de margen para que todo esté en la tarjeta gráfica
  useFrame(() => {
    if (++n.current === 3) onListo();
  });
  return null;
}

type Props = { estado: E; hueco: RefObject<HTMLElement>; elegida: number | null; onBrota: (d: number) => void; onElegir: (d: number) => void; onListo: () => void };

export function EscenaJardin(p: Props) {
  return <Lienzo>{(sombras) => <Mundo {...p} sombras={sombras} />}</Lienzo>;
}

function Mundo({ estado, hueco, elegida, onBrota, onElegir, onListo, sombras }: Props & { sombras: boolean }) {
  const d = useMemo(() => new Deshielo(), []);
  const dia = useRef(0);
  // de noche, el cielo del final del viaje a Burgos
  const noche = useRef(NOCHE * 0.62);
  return (
    <>
      <Listo onListo={onListo} />
      <Reloj d={d} estado={estado} dia={dia} />
      <Camara estado={estado} hueco={hueco} />
      <fog attach="fog" args={['#6a5fa6', 24, 105]} />
      <Cielo
        dist={noche}
        tinte={(c) => {
          const v = dia.current;
          c.arriba.lerp(alba.arriba, v);
          c.medio.lerp(alba.medio, v);
          c.abajo.lerp(alba.abajo, v);
          c.estrellas *= 1 - v;
        }}
      />
      <Iluminacion dia={dia} sombras={sombras} estado={estado} />
      <Suelo d={d} />
      <Manto d={d} />
      <Hierba d={d} n={sombras ? 11000 : 5000} />
      <Florecillas d={d} n={sombras ? 900 : 500} />
      <Piedras dia={dia} />
      <Arco dia={dia} />
      <Banco dia={dia} />
      <Farol dia={dia} />
      <Regadera />
      <Losas />
      <Pinar dia={dia} />
      <Almendros dia={dia} />
      {Array.from({ length: 24 }, (_, i) => (
        <FlorDelDia key={i} day={i + 1} estado={estado} elegida={elegida === i + 1} onElegir={onElegir} />
      ))}
      <Dedo d={d} estado={estado} onBrota={onBrota} />
      <Envoltorio estado={estado} />
      <Fuegos estado={estado} />
      <PetalosAlAire estado={estado} />
      <Llegada estado={estado} />
      <NieveQuePara dia={dia} />
    </>
  );
}
