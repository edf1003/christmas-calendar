import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { Gorro } from '../camino/Pareja';
import { granoNieve } from '../camino/texturas';
import { azar } from '../cielo';
import { cuerpo, type Galleta } from './adornos';

type V2 = [number, number];
/** De coordenadas del dibujo a la escena: el muñeco mide unas 2,2 unidades y queda centrado. */
const xy = ([x, y]: V2): V2 => [(x - 100) / 100, (131 - y) / 100];
/** Altura de la cara de arriba de la galleta. */
const Z = 0.2;

export const HIELO = '#fff8ec';
const ROJO = '#d6384f';
const VERDE = '#2f8a63';
const CHOCO = '#3a1d14';

function silueta() {
  const s = new THREE.Shape();
  for (const [, orden, resto] of cuerpo.matchAll(/([MC])([^MCZ]*)/g)) {
    const n = resto.trim().split(/\s+/).map(Number);
    if (orden === 'M') s.moveTo(...xy([n[0], n[1]]));
    else s.bezierCurveTo(...xy([n[0], n[1]]), ...xy([n[2], n[3]]), ...xy([n[4], n[5]]));
  }
  return s;
}

const corazon = (k: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.6 * k);
  s.bezierCurveTo(-1.1 * k, 0.1 * k, -0.5 * k, 1 * k, 0, 0.35 * k);
  s.bezierCurveTo(0.5 * k, 1 * k, 1.1 * k, 0.1 * k, 0, -0.6 * k);
  return s;
};

let _grano: THREE.Texture | null = null;
const grano = () => (_grano ??= granoNieve());

const crudo = new THREE.Color('#e2ab72');
const dorado = new THREE.Color('#b8692f');
const migas = new THREE.Color('#8a4a22');

/** Material de masa. `horno` va de 0 (cruda) a 1 (dorada). */
export function Masa({ horno, tono = 1 }: { horno?: MutableRefObject<number>; tono?: number }) {
  const ref = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (horno) ref.current!.color.lerpColors(crudo, dorado, horno.current);
  });
  return <meshStandardMaterial ref={ref} color={dorado.clone().multiplyScalar(tono)} bumpMap={grano()} bumpScale={5} roughness={0.82} />;
}

const Hielo = ({ c = HIELO }: { c?: string }) => <meshStandardMaterial color={c} roughness={0.38} />;

/** Cordón de glaseado que pasa por los puntos (en coordenadas del dibujo). */
function Cordon({ p, r = 0.028, c, cerrado, z = Z }: { p: V2[]; r?: number; c?: string; cerrado?: boolean; z?: number }) {
  const [geo, puntas] = useMemo(() => {
    const v = p.map((q) => new THREE.Vector3(...xy(q), z));
    return [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, cerrado), p.length * 8, r, 10, cerrado), cerrado ? [] : [v[0], v[v.length - 1]]];
    // los puntos son constantes en cada uso
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <Hielo c={c} />
      </mesh>
      {puntas.map((q, i) => (
        <mesh key={i} position={q}>
          <sphereGeometry args={[r * 1.08, 10, 8]} />
          <Hielo c={c} />
        </mesh>
      ))}
    </group>
  );
}

/** Al elegir un adorno, cae sobre la galleta y rebota un poco. */
function Cae({ children, anima }: { children: ReactNode; anima?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(anima ? 0 : 1);
  useFrame((_, dt) => {
    if (t.current >= 1) return;
    t.current = Math.min(1, t.current + Math.min(dt, 0.05) * 2.1);
    const v = t.current;
    const golpe = 1 - Math.exp(-6 * v) * Math.cos(11 * v);
    ref.current!.position.z = (1 - Math.min(1, v * 2.2)) * 0.9;
    ref.current!.scale.set(golpe, golpe, 1);
    if (v >= 1) ref.current!.scale.setScalar(1);
  });
  return <group ref={ref}>{children}</group>;
}

const Mate = ({ c, r = 0.7 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;

function Punto({ p, r, c, plano = 0.5, brillo = 0.3 }: { p: V2; r: number; c: string; plano?: number; brillo?: number }) {
  return (
    <mesh position={[...xy(p), Z]} scale={[1, 1, plano]} castShadow>
      <sphereGeometry args={[r, 20, 14]} />
      <Mate c={c} r={brillo} />
    </mesh>
  );
}

function Corazon({ p, k, c = ROJO, borde }: { p: V2; k: number; c?: string; borde?: boolean }) {
  const [dentro, fuera] = useMemo(() => {
    const op = { depth: 0.03, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 14 };
    return [new THREE.ExtrudeGeometry(corazon(k), op), new THREE.ExtrudeGeometry(corazon(k * 1.32), { ...op, depth: 0.012 })];
  }, [k]);
  return (
    <group position={[...xy(p), Z]}>
      {borde && (
        <mesh geometry={fuera} position-y={-0.015}>
          <Hielo />
        </mesh>
      )}
      <mesh geometry={dentro} position-z={borde ? 0.025 : 0} castShadow>
        <Mate c={c} r={0.28} />
      </mesh>
    </group>
  );
}

function Ojos({ v }: { v: number }) {
  return (
    <>
      {v === 0 && (
        <>
          {[82, 118].map((x) => (
            <group key={x}>
              <Punto p={[x, 62]} r={0.068} c={CHOCO} plano={0.7} brillo={0.15} />
              <Punto p={[x + 2, 60]} r={0.018} c="#fff" plano={2.6} />
            </group>
          ))}
        </>
      )}
      {v === 1 && (
        <>
          <Cordon p={[[74, 66], [78, 60], [82, 58.5], [86, 60], [90, 66]]} c={CHOCO} />
          <Cordon p={[[110, 66], [114, 60], [118, 58.5], [122, 60], [126, 66]]} c={CHOCO} />
        </>
      )}
      {v === 2 && (
        <>
          <Punto p={[82, 62]} r={0.068} c={CHOCO} plano={0.7} brillo={0.15} />
          <Punto p={[84, 60]} r={0.018} c="#fff" plano={2.6} />
          <Cordon p={[[110, 64], [114, 60], [118, 59], [122, 60], [126, 64]]} c={CHOCO} />
        </>
      )}
      {[68, 132].map((x) => (
        <Punto key={x} p={[x, 77]} r={0.075} c="#ee7f86" plano={0.22} brillo={0.6} />
      ))}
    </>
  );
}

function Boca({ v }: { v: number }) {
  const risa = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.17, 0.05);
    s.lineTo(0.17, 0.05);
    s.quadraticCurveTo(0.15, -0.15, 0, -0.15);
    s.quadraticCurveTo(-0.15, -0.15, -0.17, 0.05);
    return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  }, []);
  if (v === 0) return <Cordon p={[[84, 80], [90, 86], [100, 88.5], [110, 86], [116, 80]]} />;
  if (v === 1)
    return (
      <>
        <mesh geometry={risa} position={[...xy([100, 82]), Z - 0.005]}>
          <Mate c="#8f1f33" r={0.35} />
        </mesh>
        <Punto p={[100, 92]} r={0.07} c="#f08a92" plano={0.55} />
        <Cordon p={[[83, 77], [92, 77.5], [100, 77.5], [108, 77.5], [117, 77], [113, 89], [106, 96], [100, 97.5], [94, 96], [87, 89]]} r={0.02} cerrado z={Z + 0.02} />
      </>
    );
  return <Corazon p={[100, 86]} k={0.095} />;
}

/** Gorro de Papá Noel: cono de terciopelo que cae hacia un lado. */
function PapaNoel() {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.05, 0.43, 0.72, 40, 24, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = THREE.MathUtils.clamp(p.getY(i) / 0.72 + 0.5, 0, 1);
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const arruga = 1 + 0.035 * Math.sin(y * 24 + a * 2) * Math.sin(Math.PI * y);
      p.setXYZ(i, p.getX(i) * arruga + 0.62 * y ** 2.4, 0.72 * (y - 0.42 * y ** 3.2), p.getZ(i) * arruga);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={[...xy([99, 44]), 0.11]} rotation-z={0.07}>
      <mesh geometry={geo} scale={[1, 1, 0.55]} castShadow>
        <Mate c={ROJO} r={0.9} />
      </mesh>
      {/* borde de peluche: bolitas irregulares */}
      <mesh rotation-x={Math.PI / 2} scale={[1, 0.6, 1]} castShadow>
        <torusGeometry args={[0.44, 0.085, 12, 40]} />
        <Mate c="#fffaf2" r={1} />
      </mesh>
      {Array.from({ length: 96 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.47, ((i % 3) - 1) * 0.05 + azar(i) * 0.02, Math.sin(a) * 0.3]} castShadow>
            <sphereGeometry args={[0.05 + azar(i + 3) * 0.014, 8, 6]} />
            <Mate c="#fffaf2" r={1} />
          </mesh>
        );
      })}
      <mesh position={[0.64, 0.37, 0]} castShadow>
        <icosahedronGeometry args={[0.11, 3]} />
        <Mate c="#fffaf2" r={1} />
      </mesh>
    </group>
  );
}

function Lazo() {
  const ala = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.04);
    s.bezierCurveTo(0.12, 0.2, 0.28, 0.24, 0.3, 0.14);
    s.bezierCurveTo(0.32, 0.04, 0.32, -0.04, 0.3, -0.14);
    s.bezierCurveTo(0.28, -0.24, 0.12, -0.2, 0, -0.04);
    return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.045, bevelSegments: 5, curveSegments: 14 });
  }, []);
  return (
    <group position={[...xy([128, 34]), Z + 0.03]} rotation-z={-0.42}>
      {[0, Math.PI].map((a) => (
        <group key={a} rotation-z={a}>
          <mesh geometry={ala} castShadow>
            <Mate c={ROJO} r={0.4} />
          </mesh>
          <mesh position={[0.15, 0, 0.1]} scale={[1.5, 0.35, 0.4]}>
            <sphereGeometry args={[0.07, 12, 8]} />
            <Mate c="#a82238" r={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position-z={0.06} scale={[0.85, 1, 0.9]} castShadow>
        <sphereGeometry args={[0.095, 18, 14]} />
        <Mate c="#e84a62" r={0.35} />
      </mesh>
    </group>
  );
}

function Bufanda({ v }: { v: number }) {
  const color = v === 1 ? VERDE : ROJO;
  const vuelta = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.38, 0.36, 0.06), new THREE.Vector3(-0.3, 0.29, 0.2), new THREE.Vector3(-0.1, 0.225, 0.26), new THREE.Vector3(0.1, 0.225, 0.26), new THREE.Vector3(0.3, 0.29, 0.2), new THREE.Vector3(0.38, 0.36, 0.06)]);
    return { c, geo: new THREE.TubeGeometry(c, 40, 0.095, 14) };
  }, []);
  return (
    <group>
      <mesh geometry={vuelta.geo} castShadow>
        <Mate c={color} r={0.85} />
      </mesh>
      {v === 2 &&
        [0.14, 0.32, 0.5, 0.68, 0.86].map((t) => {
          const p = vuelta.c.getPoint(t);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), vuelta.c.getTangent(t));
          return (
            <mesh key={t} position={p} quaternion={q}>
              <torusGeometry args={[0.088, 0.018, 8, 22]} />
              <Hielo />
            </mesh>
          );
        })}
      {/* extremo que cuelga, con flecos */}
      <group position={[0.2, 0.2, 0.28]} rotation-z={0.24}>
        <RoundedBox args={[0.19, 0.44, 0.07]} radius={0.03} position-y={-0.2} castShadow>
          <Mate c={color} r={0.85} />
        </RoundedBox>
        {v === 2 &&
          [-0.12, -0.24, -0.36].map((y) => (
            <RoundedBox key={y} args={[0.2, 0.045, 0.08]} radius={0.018} position-y={y}>
              <Hielo />
            </RoundedBox>
          ))}
        {[-0.066, -0.022, 0.022, 0.066].map((x) => (
          <mesh key={x} position={[x, -0.45, 0]}>
            <capsuleGeometry args={[0.014, 0.07, 3, 6]} />
            <Mate c={color} r={0.85} />
          </mesh>
        ))}
        <mesh scale={[1.1, 1, 0.8]} castShadow>
          <sphereGeometry args={[0.115, 16, 12]} />
          <Mate c={color} r={0.85} />
        </mesh>
      </group>
    </group>
  );
}

/** Gominola con azúcar por encima. */
export function Gominola({ c, r = 0.09 }: { c: string; r?: number }) {
  return (
    <group rotation-x={Math.PI / 2}>
      <mesh castShadow scale={[1, 0.95, 1]}>
        <sphereGeometry args={[r, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.22} roughness={0.35} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const a = i * 2.4;
        const e = 0.25 + azar(i + 2) * 1.1;
        return (
          <mesh key={i} position={[Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.95, Math.sin(a) * Math.cos(e) * r]}>
            <octahedronGeometry args={[r * 0.085]} />
            <Hielo c="#ffffff" />
          </mesh>
        );
      })}
    </group>
  );
}

function Botones({ v }: { v: number }) {
  if (v === 2) return <Cordon p={[[88, 134], [112, 146], [88, 158], [112, 170], [88, 182], [112, 194]]} r={0.032} />;
  return (
    <>
      {[140, 164, 188].map((y, i) =>
        v === 0 ? (
          <group key={y} position={[...xy([100, y]), Z - 0.01]}>
            <Gominola c={[ROJO, '#2f9a6a', '#eda52e'][i]} />
          </group>
        ) : (
          <Corazon key={y} p={[100, y]} k={0.085} borde />
        ),
      )}
    </>
  );
}

/** La galleta entera, de pie y mirando a +z. */
export function Galleta3D({ g, horno, anima }: { g: Galleta; horno?: MutableRefObject<number>; anima?: boolean }) {
  const [masa, ribete, puntos] = useMemo(() => {
    const s = silueta();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 6, curveSegments: 20 });
    geo.translate(0, 0, 0.05);
    // ribete: el contorno metido hacia dentro
    const n = 150;
    const c = s.getSpacedPoints(n).slice(0, n);
    const dentro = c.map((p, i) => {
      const t = c[(i + 1) % n].clone().sub(c[(i + n - 1) % n]).normalize();
      return new THREE.Vector3(p.x + t.y * 0.055, p.y - t.x * 0.055, Z);
    });
    const curva = new THREE.CatmullRomCurve3(dentro, true);
    const motas = Array.from({ length: 46 }, (_, i) => [72 + azar(i * 2 + 1) * 56, 40 + azar(i * 2 + 2) * 168] as V2);
    return [geo, new THREE.TubeGeometry(curva, 320, 0.024, 10, true), motas];
  }, []);
  const [ojos, boca, gorro, bufanda, botones] = g;
  return (
    <group>
      <mesh geometry={masa} castShadow receiveShadow>
        <Masa horno={horno} />
      </mesh>
      <mesh geometry={ribete} castShadow>
        <Hielo />
      </mesh>
      {/* especias y azúcar */}
      {puntos.map((p, i) => (
        <mesh key={i} position={[...xy(p), Z - 0.002]} scale={[1, 1, 0.4]}>
          <sphereGeometry args={[0.006 + azar(i + 9) * 0.008, 6, 5]} />
          <meshStandardMaterial color={i % 3 ? migas : '#fff3da'} roughness={0.8} />
        </mesh>
      ))}
      <Cordon p={[[27, 116], [33, 122], [35, 129], [33, 136], [27, 142]]} />
      <Cordon p={[[173, 116], [167, 122], [165, 129], [167, 136], [173, 142]]} />
      <Cordon p={[[50, 213], [62, 216], [72, 223], [79, 233]]} />
      <Cordon p={[[150, 213], [138, 216], [128, 223], [121, 233]]} />

      {ojos >= 0 && <Cae key={`o${ojos}`} anima={anima}><Ojos v={ojos} /></Cae>}
      {boca >= 0 && <Cae key={`b${boca}`} anima={anima}><Boca v={boca} /></Cae>}
      {bufanda >= 0 && <Cae key={`f${bufanda}`} anima={anima}><Bufanda v={bufanda} /></Cae>}
      {botones >= 0 && <Cae key={`t${botones}`} anima={anima}><Botones v={botones} /></Cae>}
      {gorro >= 0 && (
        <Cae key={`g${gorro}`} anima={anima}>
          {gorro === 0 && <PapaNoel />}
          {gorro === 1 && (
            <group position={[0, 0.86 - 1.88 * 1.52, 0.11]} scale={[1.52, 1.52, 0.95]}>
              <Gorro color={VERDE} />
            </group>
          )}
          {gorro === 2 && <Lazo />}
        </Cae>
      )}
    </group>
  );
}
