import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import * as THREE from 'three';
import { torno } from './formas';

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

/** Pelo de la nuca: media esfera, solo por detrás. */
const nuca = new THREE.SphereGeometry(0.252, 28, 18, 0, Math.PI, 0.3, 2);

/** Lo común a los dos: piernas, brazos, bufanda, cabeza y gorro, con el andar. */
function Cuerpo({ paso, lado, alto, abrigo, gorro, bufanda, pelo, maleta, juntos, children }: { paso: MutableRefObject<Paso>; juntos?: MutableRefObject<number>; lado: Lado; alto: number; abrigo: string; gorro: string; bufanda: string; pelo: string; maleta?: boolean; children: ReactNode }) {
  const cuerpo = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  const fuera = useRef<THREE.Group>(null);
  const cola = useRef<THREE.Group>(null);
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
        <group ref={cabeza}>
          <mesh position-y={1.82} castShadow>
            <sphereGeometry args={[0.235, 24, 18]} />
            <Mat c="#f2c6a8" r={0.7} />
          </mesh>
          {[-1, 1].map((x) => (
            <mesh key={x} position={[x * 0.232, 1.79, 0]} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <Mat c="#eab795" r={0.7} />
            </mesh>
          ))}
          <mesh geometry={nuca} position={[0, 1.82, 0.004]} castShadow>
            <Mat c={pelo} />
          </mesh>
          <Gorro color={gorro} />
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
      <Cuerpo paso={paso} lado={-1} alto={1} abrigo="#4d5788" gorro="#d23f56" bufanda="#d23f56" pelo="#3b2822" maleta={maleta} juntos={juntos}>
        <mesh geometry={plumas} scale={[1, 1, 0.84]} castShadow receiveShadow>
          <Mat c="#4d5788" r={0.5} />
        </mesh>
        {/* capucha caída */}
        <mesh position={[0, 1.44, 0.17]} scale={[1.15, 0.72, 0.62]} castShadow>
          <sphereGeometry args={[0.2, 18, 12]} />
          <Mat c="#414a78" r={0.5} />
        </mesh>
      </Cuerpo>
      <Cuerpo paso={paso} lado={1} alto={0.93} abrigo="#ecd3bd" gorro="#3c8f68" bufanda="#d3a043" pelo="#6b412c" juntos={juntos}>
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
        {/* melena: mechones de distinto largo por encima de la bufanda */}
        {[-0.17, -0.115, -0.055, 0, 0.055, 0.115, 0.17].map((x, i) => {
          const largo = [0.42, 0.5, 0.55, 0.52, 0.57, 0.49, 0.43][i];
          return (
            <mesh key={x} position={[x * 1.05, 1.74 - largo / 2, 0.265 - x * x * 2.2]} rotation={[0.03, 0, x * 0.35]} castShadow>
              <capsuleGeometry args={[0.052, largo, 4, 10]} />
              <Mat c={i % 2 ? '#8a5638' : '#744630'} r={0.6} />
            </mesh>
          );
        })}
      </Cuerpo>
      {maleta && <Maleta />}
    </>
  );
}
