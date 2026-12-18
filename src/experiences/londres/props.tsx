import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SCENE } from './config';
import { LightPoints } from './kit';
import { M } from './materials';
import { rng } from './textures';

/* Objetos de calle londinenses: dan escala y primer plano a cada parada. */

const lathe = (p: [number, number][], seg: number) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/* ─────────────── Cabina de teléfono K6 ─────────────── */

const k6Roof = (() => {
  // cúpula rebajada de la K6: bóveda de cañón en las cuatro caras (aproximada con un torneado de 4 lados)
  return lathe([[0, 0], [0.62, 0], [0.62, 0.08], [0.55, 0.22], [0.4, 0.34], [0.16, 0.4], [0, 0.42]], 4);
})();
const glassPane = new THREE.MeshPhysicalMaterial({ color: '#2c2a28', roughness: 0.08, metalness: 0.1, transmission: 0, clearcoat: 1, emissive: '#ffd59a', emissiveIntensity: 0.55 });
const crownMat = new THREE.MeshStandardMaterial({ color: '#d8b45a', metalness: 0.8, roughness: 0.3 });
const signMat = new THREE.MeshStandardMaterial({ color: '#f6f0e2', emissive: '#fff4dc', emissiveIntensity: 1.6, toneMapped: false });

export function PhoneBox({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  const red = M.redPaint();
  return (
    <group position={position} rotation-y={rotation}>
      {/* zócalo */}
      <mesh position={[0, 0.06, 0]} material={red} castShadow receiveShadow>
        <boxGeometry args={[1.08, 0.12, 1.08]} />
      </mesh>
      {/* pilares de esquina */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.47, 1.3, sz * 0.47]} material={red} castShadow>
            <boxGeometry args={[0.14, 2.4, 0.14]} />
          </mesh>
        )),
      )}
      {/* caras con cuadrícula de cristales */}
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation-y={(k * Math.PI) / 2}>
          <mesh position={[0, 1.25, 0.47]} material={red} castShadow>
            <boxGeometry args={[0.82, 2.2, 0.05]} />
          </mesh>
          {Array.from({ length: 8 }, (_, r) =>
            [-1, 0, 1].map((c) => (
              <mesh key={`${r}${c}`} position={[c * 0.24, 0.52 + r * 0.22, 0.5]} material={glassPane}>
                <planeGeometry args={[0.2, 0.18]} />
              </mesh>
            )),
          )}
          {/* rótulo TELEPHONE iluminado */}
          <mesh position={[0, 2.43, 0.52]} material={signMat}>
            <planeGeometry args={[0.7, 0.1]} />
          </mesh>
          <mesh position={[0, 2.62, 0.5]} material={crownMat}>
            <circleGeometry args={[0.07, 12]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.52, 0]} material={red} castShadow>
        <boxGeometry args={[1.02, 0.26, 1.02]} />
      </mesh>
      <mesh position={[0, 2.64, 0]} geometry={k6Roof} material={red} rotation-y={Math.PI / 4} castShadow />
      <pointLight position={[0, 1.6, 0]} intensity={1.2} distance={3} color="#ffd59a" />
    </group>
  );
}

/* ─────────────── Buzón de columna (pillar box) ─────────────── */

const pillarGeo = lathe(
  [[0, 0], [0.3, 0], [0.31, 0.04], [0.27, 0.1], [0.27, 0.16], [0.25, 0.2], [0.25, 1.1], [0.28, 1.14], [0.3, 1.2], [0.3, 1.26], [0.27, 1.3], [0.24, 1.38], [0.18, 1.48], [0.1, 1.54], [0.05, 1.58], [0, 1.6]],
  32,
);
export function PostBox({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh geometry={pillarGeo} material={M.redPaint()} castShadow receiveShadow />
      <mesh position={[0, 1.02, 0.25]}>
        <boxGeometry args={[0.24, 0.04, 0.02]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.78, 0.25]}>
        <planeGeometry args={[0.16, 0.12]} />
        <meshStandardMaterial color="#efe8d8" roughness={0.6} />
      </mesh>
    </group>
  );
}

/* ─────────────── Bolardos (instanciados) ─────────────── */

const bollardGeo = lathe([[0, 0], [0.12, 0], [0.12, 0.06], [0.1, 0.1], [0.095, 0.7], [0.11, 0.76], [0.11, 0.82], [0.07, 0.88], [0.03, 0.92], [0, 0.93]], 16);

export function Bollards({ x, from, to, step = 2.4, seed = 1 }: { x: number; from: number; to: number; step?: number; seed?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const R = rng(seed);
    const out: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (let z = from; z > to; z -= step) {
      o.position.set(x + (R() - 0.5) * 0.05, 0.14, z);
      o.rotation.set((R() - 0.5) * 0.03, R() * 6, (R() - 0.5) * 0.03);
      const s = 0.96 + R() * 0.08;
      o.scale.set(s, s, s);
      o.updateMatrix();
      out.push(o.matrix.clone());
    }
    return out;
  }, [x, from, to, step, seed]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    items.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  if (!SCENE.props) return null;
  return <instancedMesh ref={ref} args={[bollardGeo, M.iron(), items.length]} castShadow receiveShadow />;
}

/* ─────────────── Banco de madera y hierro ─────────────── */

const woodMat = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.75 });
const bracketGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0).lineTo(0.06, 0).lineTo(0.08, 0.42).lineTo(0.5, 0.42).lineTo(0.5, 0.46).lineTo(0.1, 0.48).lineTo(0.06, 0.9).lineTo(0.02, 0.9).lineTo(0.04, 0.46).lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
})();
export function Bench({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  if (!SCENE.props) return null;
  return (
    <group position={position} rotation-y={rotation}>
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} geometry={bracketGeo} material={M.iron()} position={[x, 0.14, -0.25]} rotation-y={-Math.PI / 2} castShadow />
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.58, -0.18 + i * 0.13]} material={woodMat} castShadow receiveShadow>
          <boxGeometry args={[1.9, 0.04, 0.1]} />
        </mesh>
      ))}
      {[0, 1].map((i) => (
        <mesh key={i} position={[0, 0.78 + i * 0.16, -0.27]} rotation-x={-0.15} material={woodMat} castShadow>
          <boxGeometry args={[1.9, 0.1, 0.04]} />
        </mesh>
      ))}
    </group>
  );
}

/* ─────────────── Corona de Navidad (toro con ruido + lazo) ─────────────── */

const wreathGeo = (() => {
  const g = new THREE.TorusGeometry(0.42, 0.13, 16, 48);
  const p = g.getAttribute('position');
  const R = rng(3);
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (R() - 0.5) * 0.25;
    p.setXYZ(i, p.getX(i) * (1 + (k - 1) * 0.15), p.getY(i) * (1 + (k - 1) * 0.15), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
})();
const wreathMat = new THREE.MeshStandardMaterial({ color: '#1d4228', roughness: 0.9 });
export function Wreath({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh geometry={wreathGeo} material={wreathMat} castShadow />
      <mesh position={[0, -0.42, 0.1]} material={M.redPaint()}>
        <sphereGeometry args={[0.09, 12, 8]} />
      </mesh>
    </group>
  );
}

/* ─────────────── Bosque (árboles instanciados) ─────────────── */

const crownGeo = (() => {
  // copa irregular: icosaedro deformado con ruido para que no parezca una bola
  const g = new THREE.IcosahedronGeometry(1, 4);
  const p = g.getAttribute('position');
  const R = rng(17);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + Math.sin(v.x * 3.1 + v.y * 1.7) * 0.12 + Math.sin(v.z * 4.3 - v.y * 2.2) * 0.1 + Math.sin(v.x * 9.7 + v.z * 8.3) * 0.04 + (R() - 0.5) * 0.03;
    v.multiplyScalar(n);
    p.setXYZ(i, v.x, v.y * 0.9, v.z);
  }
  g.computeVertexNormals();
  return g;
})();
const trunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 1, 7).translate(0, 0.5, 0);
const treeCrownMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }); // el tono va por instancia
const trunkMat = new THREE.MeshStandardMaterial({ color: '#2a211a', roughness: 0.9 });

type Rect = [number, number, number, number]; // xmin, xmax, zmin, zmax

/** Bosque denso en unas zonas rectangulares; algunos árboles llevan guirnaldas de luz. */
export function Forest({ areas, spacing = 4.2, seed = 1, lit = 0.12 }: { areas: Rect[]; spacing?: number; seed?: number; lit?: number }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const data = useMemo(() => {
    const R = rng(seed);
    const t: THREE.Matrix4[] = [], c: THREE.Matrix4[] = [], cc: THREE.Color[] = [];
    const lights: number[] = [];
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    for (const [x0, x1, z0, z1] of areas)
      for (let x = x0; x < x1; x += spacing)
        for (let z = z0; z < z1; z += spacing) {
          const px = x + (R() - 0.5) * spacing * 0.9, pz = z + (R() - 0.5) * spacing * 0.9;
          const h = 4 + R() * 3.5, s = 2.6 + R() * 1.8;
          o.position.set(px, 0, pz);
          o.rotation.set(0, R() * 6, 0);
          o.scale.set(1, h, 1);
          o.updateMatrix();
          t.push(o.matrix.clone());
          for (let k = 0; k < 3; k++) {
            o.position.set(px + (R() - 0.5) * s * 0.7, h + s * 0.55 + (R() - 0.2) * s * 0.6, pz + (R() - 0.5) * s * 0.7);
            o.rotation.set(R(), R() * 6, R());
            const sc = s * (0.7 + R() * 0.45);
            o.scale.set(sc, sc * (0.85 + R() * 0.3), sc);
            o.updateMatrix();
            c.push(o.matrix.clone());
            cc.push(tint.setHSL(0.29 + (R() - 0.5) * 0.06, 0.32 + R() * 0.15, 0.16 + R() * 0.08).clone());
          }
          if (R() < lit) {
            // guirnalda en espiral alrededor de la copa
            const top = h + s * 1.4;
            for (let a = 0; a < Math.PI * 14; a += 0.22) {
              const y = h * 0.6 + (a / (Math.PI * 14)) * (top - h * 0.6);
              const r = s * 0.95 * (1 - ((y - h * 0.6) / (top - h * 0.6)) * 0.5);
              lights.push(px + Math.cos(a) * r, y, pz + Math.sin(a) * r);
            }
          }
        }
    return { t, c, cc, lights };
  }, [areas, spacing, seed, lit]);
  useLayoutEffect(() => {
    const tm = trunks.current, cm = crowns.current;
    if (!tm || !cm) return;
    data.t.forEach((m, i) => tm.setMatrixAt(i, m));
    data.c.forEach((m, i) => {
      cm.setMatrixAt(i, m);
      cm.setColorAt(i, data.cc[i]);
    });
    tm.instanceMatrix.needsUpdate = true;
    cm.instanceMatrix.needsUpdate = true;
    if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    tm.computeBoundingSphere();
    cm.computeBoundingSphere();
  }, [data]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeo, trunkMat, data.t.length]} castShadow receiveShadow />
      <instancedMesh ref={crowns} args={[crownGeo, treeCrownMat, data.c.length]} castShadow receiveShadow />
      {data.lights.length > 0 && <LightPoints points={data.lights} size={0.14} intensity={2.8} color="#ffe2a8" twinkle={0.6} />}
    </group>
  );
}
