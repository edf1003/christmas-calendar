import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { torno } from './formas';
import { geoMelena, geoPeloCorto } from './pelo';

export type Paso = { fase: number; marcha: number };
type Lado = 1 | -1;

const Mat = ({ c, r = 0.85 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;

/** Gorro de lana con vuelta acanalada y pompón. */
export function Gorro({ color }: { color: string }) {
  const [copa, vuelta] = useMemo(() => {
    const canales = (g: THREE.BufferGeometry, n: number, k: number) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const f = 1 + k * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * n);
        p.setX(i, p.getX(i) * f);
        p.setZ(i, p.getZ(i) * f);
      }
      g.computeVertexNormals();
      return g;
    };
    return [
      canales(torno([[0.262, 0], [0.268, 0.07], [0.24, 0.17], [0.16, 0.25], [0.05, 0.285], [0, 0.288]], 96), 16, 0.018),
      canales(torno([[0.25, -0.05], [0.288, -0.045], [0.296, 0], [0.288, 0.05], [0.25, 0.055]], 96), 24, 0.02),
    ];
  }, []);
  return (
    <group position-y={1.88} rotation-x={0.1}>
      <mesh geometry={copa} castShadow>
        <Mat c={color} />
      </mesh>
      <mesh geometry={vuelta} castShadow>
        <Mat c="#fff6e8" />
      </mesh>
      {/* pompón de mechones */}
      <group position-y={0.34}>
        {Array.from({ length: 16 }, (_, i) => {
          const y = 1 - (i / 15) * 2;
          const r = Math.sqrt(1 - y * y);
          return (
            <mesh key={i} position={[Math.cos(i * 2.4) * r * 0.052, y * 0.052, Math.sin(i * 2.4) * r * 0.052]}>
              <icosahedronGeometry args={[0.052, 1]} />
              <Mat c="#fff6e8" />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function Pierna({ refer, x }: { refer: RefObject<THREE.Group>; x: number }) {
  return (
    <group ref={refer} position={[x, 0.78, 0]}>
      <mesh position-y={-0.3} castShadow>
        <capsuleGeometry args={[0.092, 0.46, 4, 12]} />
        <Mat c="#34335a" />
      </mesh>
      {/* bota con caña, puntera y suela */}
      <mesh position-y={-0.56} castShadow>
        <cylinderGeometry args={[0.112, 0.1, 0.24, 14]} />
        <Mat c="#85533a" r={0.6} />
      </mesh>
      <mesh position={[0, -0.67, -0.07]} scale={[1, 0.72, 1.6]} castShadow>
        <sphereGeometry args={[0.105, 14, 10]} />
        <Mat c="#85533a" r={0.6} />
      </mesh>
      <mesh position={[0, -0.735, -0.05]}>
        <boxGeometry args={[0.19, 0.04, 0.38]} />
        <Mat c="#2a1c22" />
      </mesh>
      <mesh position-y={-0.445} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.105, 0.028, 8, 18]} />
        <Mat c="#f3e4d2" />
      </mesh>
    </group>
  );
}

function Brazo({ color, guante, refer, lado, giro }: { color: string; guante: string; refer?: RefObject<THREE.Group>; lado: Lado; giro: [number, number] }) {
  return (
    <group ref={refer} position={[lado * 0.27, 1.42, 0]} rotation={[giro[0], 0, giro[1]]}>
      <mesh position-y={-0.27} castShadow>
        <capsuleGeometry args={[0.088, 0.42, 4, 12]} />
        <Mat c={color} />
      </mesh>
      <mesh position-y={-0.52} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.078, 0.022, 8, 16]} />
        <Mat c={guante} />
      </mesh>
      <mesh position-y={-0.61} scale={[1, 1.15, 0.9]} castShadow>
        <sphereGeometry args={[0.082, 12, 10]} />
        <Mat c={guante} />
      </mesh>
    </group>
  );
}

/** Ojos, cejas, nariz, sonrisa y colorete. Se ve cuando se giran el uno hacia el otro. */
function Cara({ ella }: { ella: boolean }) {
  const [boca, ceja, pestana] = useMemo(() => {
    const arco = (p: [number, number, number][], g: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), 14, g, 6);
    return [
      arco([[-0.058, 1.724, -0.206], [-0.028, 1.708, -0.206], [0, 1.703, -0.207], [0.028, 1.708, -0.206], [0.058, 1.724, -0.206]], 0.0075),
      arco([[-0.034, 0, 0.007], [0, 0.011, 0], [0.034, 0.003, 0.012]], ella ? 0.006 : 0.0095),
      arco([[0.012, 0.022, 0], [0.026, 0.024, 0.004], [0.041, 0.034, 0.012]], 0.0045),
    ];
  }, [ella]);
  const pelo = ella ? '#4a2a1d' : '#1f1411';
  return (
    <group>
      {[-1, 1].map((l) => (
        <group key={l}>
          <group position={[l * 0.083, 1.796, -0.212]} rotation-y={-l * 0.34}>
            <mesh scale={[0.85, 1.15, 0.45]}>
              <sphereGeometry args={[0.03, 16, 14]} />
              <meshStandardMaterial color="#2a1812" roughness={0.12} />
            </mesh>
            <mesh position={[0.008, 0.012, -0.0095]}>
              <sphereGeometry args={[0.0075, 8, 8]} />
              <meshBasicMaterial color="#fff" />
            </mesh>
            {ella && (
              <group scale={[l, 1, 1]}>
                <mesh geometry={pestana} position-z={-0.01}>
                  <Mat c={pelo} />
                </mesh>
              </group>
            )}
          </group>
          <group position={[l * 0.086, 1.846, -0.222]} rotation-y={-l * 0.36} scale={[l, 1, 1]}>
            <mesh geometry={ceja}>
              <Mat c={pelo} />
            </mesh>
          </group>
          <mesh position={[l * 0.128, 1.745, -0.176]} rotation-y={-l * 0.62} scale={[1, 0.72, 0.28]}>
            <sphereGeometry args={[0.04, 14, 10]} />
            <meshStandardMaterial color="#ee9486" roughness={0.9} transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.762, -0.234]} scale={[0.95, 0.85, 1]}>
        <sphereGeometry args={[0.026, 14, 12]} />
        <Mat c="#eeb896" r={0.65} />
      </mesh>
      <mesh geometry={boca}>
        <Mat c={ella ? '#c4474f' : '#a8584e'} r={0.5} />
      </mesh>
    </group>
  );
}

/** Lo común a los dos: piernas, brazos, bufanda, cabeza y gorro, con el andar. */
function Cuerpo({ paso, lado, alto, abrigo, gorro, bufanda, melena, maleta, juntos, children }: { paso: MutableRefObject<Paso>; juntos?: MutableRefObject<number>; lado: Lado; alto: number; abrigo: string; gorro: string; bufanda: string; melena?: boolean; maleta?: boolean; children: ReactNode }) {
  const cuerpo = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  const fuera = useRef<THREE.Group>(null);
  const cola = useRef<THREE.Group>(null);
  const suelta = useRef<THREE.Group>(null);
  const pelo = useMemo(() => (melena ? geoMelena() : geoPeloCorto()), [melena]);
  const todo = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const { fase, marcha } = paso.current;
    const t = clock.elapsedTime;
    const f = fase + (lado > 0 ? 0 : 0.5);
    const v = Math.sin(f) * 0.58 * marcha;
    a.current!.rotation.x = v;
    b.current!.rotation.x = -v;
    cuerpo.current!.position.y = Math.abs(Math.cos(f)) * 0.06 * marcha + Math.sin(t * 1.8 + lado) * 0.01;
    cuerpo.current!.rotation.z = Math.sin(f) * 0.035 * marcha;
    if (!maleta) fuera.current!.rotation.x = v * 0.75;
    cola.current!.rotation.x = 0.12 + marcha * 0.4 + Math.sin(t * 6) * 0.1 * (0.25 + marcha);
    // `juntos`: se giran el uno hacia el otro
    const j = juntos?.current ?? 0;
    todo.current!.rotation.y = lado * j * 0.85;
    // parados, se miran de vez en cuando; andando, miran al frente
    const mirar = Math.max(0, Math.sin(t * 0.55 + (lado > 0 ? 0.5 : 0))) ** 2;
    cabeza.current!.rotation.y = lado * Math.max(mirar * 0.75, j * 0.55) * (1 - marcha * 0.8);
    cabeza.current!.rotation.z = lado * 0.05;
    if (suelta.current) {
      const m = suelta.current.rotation;
      m.y += (cabeza.current!.rotation.y * 0.8 - m.y) * 0.12;
      m.z = lado * 0.05 - Math.sin(f) * 0.06 * marcha + Math.sin(t * 1.3) * 0.015;
      m.x = -Math.abs(Math.sin(f)) * 0.05 * marcha;
    }
  });

  return (
    <group ref={todo} position-x={lado * 0.45} scale={alto}>
      <Pierna refer={a} x={-0.13} />
      <Pierna refer={b} x={0.13} />
      <group ref={cuerpo}>
        {children}
        {/* bufanda: dos vueltas y un extremo que ondea */}
        <mesh position-y={1.53} rotation-x={Math.PI / 2 + 0.08} castShadow>
          <torusGeometry args={[0.165, 0.075, 12, 28]} />
          <Mat c={bufanda} />
        </mesh>
        <mesh position-y={1.6} rotation-x={Math.PI / 2 - 0.1}>
          <torusGeometry args={[0.15, 0.062, 12, 28]} />
          <Mat c={bufanda} />
        </mesh>
        <group ref={cola} position={[lado * 0.17, 1.52, 0.2]} rotation-z={lado * 0.12}>
          <RoundedBox args={[0.13, 0.5, 0.045]} radius={0.02} position-y={-0.24} castShadow>
            <Mat c={bufanda} />
          </RoundedBox>
          {[-0.045, -0.015, 0.015, 0.045].map((x) => (
            <mesh key={x} position={[x, -0.52, 0]}>
              <cylinderGeometry args={[0.009, 0.006, 0.08, 5]} />
              <Mat c={bufanda} />
            </mesh>
          ))}
        </group>
        <Brazo color={abrigo} guante={bufanda} lado={-lado as Lado} giro={[0, -lado * 0.27]} />
        <Brazo color={abrigo} guante={bufanda} lado={lado} refer={fuera} giro={maleta ? [0.42, lado * 0.16] : [0, lado * 0.17]} />
        {melena && (
          <group ref={suelta} position-y={1.82}>
            <mesh geometry={pelo} position-y={-1.82} castShadow receiveShadow>
              <meshPhysicalMaterial vertexColors roughness={0.42} sheen={0.35} sheenRoughness={0.4} sheenColor="#c98a5c" />
            </mesh>
          </group>
        )}
        {/* cabeza y melena giran desde el centro de la cabeza */}
        <group ref={cabeza} position-y={1.82}>
          <group position-y={-1.82}>
          <mesh position-y={1.82} castShadow>
            <sphereGeometry args={[0.235, 24, 18]} />
            <Mat c="#f2c6a8" r={0.7} />
          </mesh>
          {/* las orejas de ella quedan bajo la melena */}
          {(melena ? [] : [-1, 1]).map((x) => (
            <mesh key={x} position={[x * 0.236, 1.79, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <Mat c="#eab795" r={0.7} />
            </mesh>
          ))}
          <Cara ella={!!melena} />
          <mesh geometry={pelo} castShadow receiveShadow visible={!melena}>
            <meshStandardMaterial vertexColors roughness={0.55} />
          </mesh>
          <Gorro color={gorro} />
          </group>
        </group>
      </group>
    </group>
  );
}

function Maleta() {
  return (
    <group position={[-0.93, 0.52, 0.5]} rotation-x={0.34}>
      <RoundedBox args={[0.46, 0.7, 0.26]} radius={0.06} smoothness={3} castShadow>
        <Mat c="#e2a03a" r={0.45} />
      </RoundedBox>
      {[-0.15, -0.05, 0.05, 0.15].map((x) => (
        <RoundedBox key={x} args={[0.035, 0.58, 0.02]} radius={0.009} position={[x, 0, 0.134]}>
          <Mat c="#c78426" r={0.45} />
        </RoundedBox>
      ))}
      {/* pegatina de corazón */}
      <group position={[0.08, 0.16, 0.148]} rotation-z={0.2} scale={0.055}>
        <mesh position={[-0.45, 0.35, 0]}>
          <circleGeometry args={[0.7, 16]} />
          <Mat c="#d8435a" />
        </mesh>
        <mesh position={[0.45, 0.35, 0]}>
          <circleGeometry args={[0.7, 16]} />
          <Mat c="#d8435a" />
        </mesh>
        <mesh position-y={-0.12} rotation-z={Math.PI / 4}>
          <planeGeometry args={[1.32, 1.32]} />
          <Mat c="#d8435a" />
        </mesh>
      </group>
      {[-0.13, 0.13].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.5, -0.06]}>
            <cylinderGeometry args={[0.013, 0.013, 0.4, 8]} />
            <Mat c="#c9cbdc" r={0.3} />
          </mesh>
          <mesh position={[x * 1.3, -0.39, 0.06]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.055, 0.055, 0.05, 14]} />
            <Mat c="#231c33" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.7, -0.06]} rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.025, 0.24, 4, 10]} />
        <Mat c="#231c33" />
      </mesh>
    </group>
  );
}

/** Los dos, de espaldas y de la mano: él con plumífero (y la maleta, si hay viaje), ella con abrigo largo y melena. */
export function Pareja({ paso, juntos, maleta = true }: { paso: MutableRefObject<Paso>; juntos?: MutableRefObject<number>; maleta?: boolean }) {
  const [plumas, abrigo] = useMemo(() => {
    // plumífero: un anillo inflado por cada costura
    const anillos: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const y = 0.72 + i * 0.135;
      const r = [0.315, 0.325, 0.325, 0.32, 0.3, 0.25][i];
      anillos.push([r - 0.035, y], [r, y + 0.068]);
    }
    const p = torno([[0.02, 0.7], ...anillos, [0.15, 1.56], [0, 1.57]], 30);
    const l = torno([[0.02, 0.56], [0.4, 0.55], [0.385, 0.66], [0.33, 0.88], [0.255, 1.08], [0.262, 1.24], [0.268, 1.4], [0.2, 1.51], [0, 1.55]], 30);
    return [p, l];
  }, []);

  return (
    <>
      <Cuerpo paso={paso} lado={-1} alto={1} abrigo="#4d5788" gorro="#d23f56" bufanda="#d23f56" maleta={maleta} juntos={juntos}>
        <mesh geometry={plumas} scale={[1, 1, 0.84]} castShadow receiveShadow>
          <Mat c="#4d5788" r={0.5} />
        </mesh>
        {/* capucha caída */}
        <mesh position={[0, 1.44, 0.17]} scale={[1.15, 0.72, 0.62]} castShadow>
          <sphereGeometry args={[0.2, 18, 12]} />
          <Mat c="#414a78" r={0.5} />
        </mesh>
      </Cuerpo>
      <Cuerpo paso={paso} lado={1} alto={0.93} abrigo="#ecd3bd" gorro="#3c8f68" bufanda="#d3a043" melena juntos={juntos}>
        <mesh geometry={abrigo} scale={[1, 1, 0.84]} castShadow receiveShadow>
          <Mat c="#ecd3bd" />
        </mesh>
        {/* cinturón, trabilla y abertura del abrigo */}
        <mesh position-y={1.07} rotation-x={Math.PI / 2} scale={[1, 0.84, 1]}>
          <torusGeometry args={[0.258, 0.024, 8, 30]} />
          <Mat c="#c9a688" />
        </mesh>
        <mesh position={[0, 0.76, 0.306]} rotation-x={-0.24}>
          <boxGeometry args={[0.012, 0.36, 0.01]} />
          <Mat c="#b8957a" />
        </mesh>
      </Cuerpo>
      {maleta && <Maleta />}
    </>
  );
}
