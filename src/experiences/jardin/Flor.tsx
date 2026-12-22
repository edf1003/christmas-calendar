import { useMemo, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { flowerGenes, jitterSet } from '../../lib/seed';

/** Pétalo con cuenco, nervio central y punta que se riza. Nace en el origen y crece hacia +y. */
function geoPetalo(largo: number, ancho: number, cuenco: number, rizo: number, base: THREE.Color, medio: THREE.Color, punta: THREE.Color) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 18);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2; // -1..1 a lo ancho
    const v = p.getY(i) + 0.5; // 0..1 a lo largo
    // base estrecha, cuerpo ancho y punta redonda
    const w = ancho * (0.16 + 0.84 * THREE.MathUtils.smoothstep(v, 0, 0.62)) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (v - 0.55) / 0.45) ** 2.2));
    const borde = Math.sin(v * 17 + u * 3) * 0.018 * Math.abs(u) ** 3 * v;
    p.setXYZ(i, u * w, v * largo, cuenco * u * u * w * 0.9 + rizo * v * v * largo - 0.03 * Math.exp(-((u / 0.16) ** 2)) * Math.sin(Math.PI * v) + borde);
    c.lerpColors(base, medio, THREE.MathUtils.smoothstep(v, 0, 0.45)).lerp(punta, THREE.MathUtils.smoothstep(v, 0.45, 1));
    c.multiplyScalar(1 - 0.16 * Math.exp(-((u / 0.12) ** 2)) * (1 - v));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL((((h % 360) + 360) % 360) / 360, s, l);

/** Altura a la que queda la flor sobre el suelo. */
export const TALLO = 1.25;

export const colorDia = (day: number) => `hsl(${flowerGenes(day).hue} 78% 72%)`;

/**
 * La flor de un día, con los mismos rasgos (color, pétalos, proporciones) que la de su casilla.
 * `abierta` va de 0 (capullo bajo la nieve) a 1.
 */
export function Flor({ day, abierta, grande = false, enRamo }: { day: number; abierta: MutableRefObject<number>; grande?: boolean; enRamo?: MutableRefObject<number> }) {
  const capas = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const planta = useRef<THREE.Group>(null);
  const centro = useRef<THREE.MeshStandardMaterial>(null);

  const f = useMemo(() => {
    const g = flowerGenes(day);
    const j = jitterSet(day * 31 + 5);
    const n = grande ? 9 : g.petals;
    const L = (grande ? 0.95 : 0.74) * (0.72 + g.petalLength * 0.4);
    const W = L * (0.27 + g.petalWidth * 0.62);
    const mk = (k: number, claro: number) =>
      geoPetalo(L * k, W * (0.8 + k * 0.2), 0.55 + j[1] * 0.5, -0.1 - j[2] * 0.22, hsl(g.hue - 12, 0.8, 0.3), hsl(g.hue, 0.85, 0.5 + claro), hsl(g.hue + 5, 0.85, 0.68 + claro * 0.7));
    const pisos = [
      { geo: mk(1, 0), n, abre: 1.32, giro: 0, y: 0 },
      { geo: mk(0.8, 0.06), n, abre: 0.98, giro: Math.PI / n, y: 0.02 },
      { geo: mk(0.56, 0.12), n: Math.max(4, n - 2), abre: 0.56, giro: 0.4, y: 0.04 },
    ];
    const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3((j[3] - 0.5) * 0.22, TALLO * 0.45, (j[4] - 0.5) * 0.16), new THREE.Vector3(0, TALLO, 0)]);
    const verde = [hsl(140, 0.35, 0.22), hsl(128, 0.42, 0.36), hsl(100, 0.45, 0.5)] as const;
    const hoja = geoPetalo(0.62, 0.13, 0.9, -0.35, ...verde);
    const sepalo = geoPetalo(0.24, 0.07, 0.6, -0.25, ...verde);
    return { pisos, tallo: new THREE.TubeGeometry(curva, 20, 0.026, 8), hoja, sepalo, j, inclina: 0.32 + j[5] * 0.35, gira: (j[6] - 0.5) * 0.9 };
  }, [day, grande]);

  useFrame(({ clock }) => {
    const v = abierta.current;
    const t = clock.elapsedTime;
    const crece = THREE.MathUtils.smoothstep(v, 0, 0.5);
    planta.current!.scale.setScalar(0.16 + 0.84 * crece);
    planta.current!.rotation.z = Math.sin(t * 0.9 + day) * 0.025;
    const abre = THREE.MathUtils.smoothstep(v, 0.35, 1);
    // en el ramo, la flor se recoge para que se distinga cada una
    const r = enRamo?.current ?? 0;
    cabeza.current!.scale.setScalar(1 - r * 0.36);
    cabeza.current!.rotation.set(f.inclina * (0.3 + 0.7 * abre) * (1 - r), f.gira, 0);
    capas.current!.children.forEach((piso, k) => {
      const p = f.pisos[k];
      // las capas de fuera se abren antes que las de dentro
      const a = THREE.MathUtils.clamp(abre * 1.35 - k * 0.17, 0, 1);
      const angulo = 0.1 + (p.abre - 0.1) * a * (2 - a) + Math.sin(t * 1.2 + day + k) * 0.015;
      piso.children.forEach((q, i) => {
        q.children[0].rotation.x = angulo * (0.94 + f.j[(i + k * 7) % 48] * 0.14);
        q.children[0].scale.setScalar(0.62 + 0.38 * a);
      });
    });
    centro.current!.emissiveIntensity = 0.3 + abre * 0.55;
  });

  return (
    <group ref={planta}>
      <mesh geometry={f.tallo} castShadow>
        <meshStandardMaterial color="#3f7a4c" roughness={0.7} />
      </mesh>
      {[0.32, 0.55].map((y, i) => (
        <mesh key={y} geometry={f.hoja} position={[0, y, 0]} rotation={[0.75, i * 2.6 + f.j[7] * 3, 0, 'YXZ']} castShadow>
          <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.65} />
        </mesh>
      ))}
      <group ref={cabeza} position-y={TALLO}>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} geometry={f.sepalo} position-y={-0.03} rotation={[1.25, (i / 5) * Math.PI * 2, 0, 'YXZ']}>
            <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.7} />
          </mesh>
        ))}
        <group ref={capas}>
          {f.pisos.map((p, k) => (
            <group key={k} position-y={p.y} rotation-y={p.giro}>
              {Array.from({ length: p.n }, (_, i) => (
                <group key={i} rotation-y={(i / p.n) * Math.PI * 2 + (f.j[(i + k * 9) % 48] - 0.5) * 0.14}>
                  <mesh geometry={p.geo} position-z={0.03} castShadow={k === 0}>
                    <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.62} emissive={colorDia(day)} emissiveIntensity={0.07} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
        <mesh position-y={0.055} scale={[1, 0.65, 1]}>
          <sphereGeometry args={[0.085, 18, 12]} />
          <meshStandardMaterial ref={centro} color="#f0c25a" emissive="#ffb43c" roughness={0.6} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 2.4;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.08, 0.13 + (i % 3) * 0.02, Math.sin(a) * 0.08]}>
              <sphereGeometry args={[0.015, 8, 6]} />
              <meshBasicMaterial color="#fff0b8" />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
