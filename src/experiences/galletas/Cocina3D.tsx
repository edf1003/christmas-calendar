import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { torno } from '../camino/formas';
import { Luz, encendido } from '../camino/Lugares';
import { azar } from '../cielo';
import type { Galleta } from './adornos';
import { Galleta3D, Gominola, HIELO } from './Galleta3D';
import { azulejo, madera, vistaNoche } from './pinturas';

const Mat = ({ c, r = 0.8, m = 0 }: { c: string; r?: number; m?: number }) => <meshStandardMaterial color={c} roughness={r} metalness={m} />;
const dulces = ['#d6384f', '#2f9a6a', '#eda52e', '#9b7be0', '#f3a5bb'];

/** Pared, ventana y encimera: el fondo que comparten la mesa y el horno. */
export function Paredes() {
  const [pared, mesa, vista] = useMemo(() => [azulejo([4, 5]), madera([2, 1.4]), vistaNoche()], []);
  return (
    <group>
      <mesh position={[0, 2, -4]} receiveShadow>
        <planeGeometry args={[18, 13]} />
        <meshStandardMaterial map={pared} roughness={0.35} />
      </mesh>
      <mesh position={[0, -1.62, -0.6]} receiveShadow>
        <boxGeometry args={[18, 0.3, 7]} />
        <meshStandardMaterial map={mesa} roughness={0.55} />
      </mesh>
      {/* mueble bajo la encimera */}
      <mesh position={[0, -5.7, -0.8]}>
        <boxGeometry args={[18, 8, 7]} />
        <Mat c="#efe0cb" r={0.6} />
      </mesh>
      {[-6, -2.9, 0.2, 3.3, 6.4].map((x) => (
        <group key={x} position={[x, -3.9, 2.72]}>
          <RoundedBox args={[2.9, 3.9, 0.12]} radius={0.05}>
            <Mat c="#f6ead8" r={0.55} />
          </RoundedBox>
          <mesh position={[1.1, 1.4, 0.12]}>
            <sphereGeometry args={[0.08, 14, 10]} />
            <Mat c="#d9a24a" r={0.3} m={0.6} />
          </mesh>
        </group>
      ))}
      {/* ventana, a la izquierda */}
      <group position={[-2.35, 2.1, -3.9]}>
        <mesh>
          <planeGeometry args={[2.3, 2.9]} />
          <meshBasicMaterial map={vista} />
        </mesh>
        {[[0, 1.5, 2.6, 0.2], [0, -1.5, 2.6, 0.2], [-1.2, 0, 0.2, 3], [1.2, 0, 0.2, 3], [0, 0.35, 0.09, 2.9], [0, 0.35, 2.4, 0.09]].map(([x, y, w, h], i) => (
          <RoundedBox key={i} args={[w, i === 4 ? 2.9 : h, 0.2]} radius={0.04} position={[x, i === 4 ? 0 : y, 0.08]} castShadow>
            <Mat c="#f1dfc9" r={0.6} />
          </RoundedBox>
        ))}
        <RoundedBox args={[2.9, 0.16, 0.5]} radius={0.05} position={[0, -1.66, 0.2]} castShadow>
          <Mat c="#f1dfc9" r={0.6} />
        </RoundedBox>
        {/* nieve en el alféizar y maceta */}
        <RoundedBox args={[2.1, 0.16, 0.1]} radius={0.05} position={[0, -1.36, 0.06]}>
          <Mat c="#f2f5ff" r={1} />
        </RoundedBox>
      </group>
      {/* balda, a la derecha */}
      <group position={[2.75, 1.75, -3.6]}>
        <RoundedBox args={[2.7, 0.13, 0.75]} radius={0.04} castShadow receiveShadow>
          <Mat c="#b8794c" r={0.6} />
        </RoundedBox>
        <group position={[-0.65, 0.07, 0]}>
          {/* tarro de gominolas */}
          {Array.from({ length: 34 }, (_, i) => {
            const capa = Math.floor(i / 7);
            const a = (i % 7) * 0.9 + capa * 0.4;
            const r = i % 7 ? 0.21 : 0;
            return (
              <mesh key={i} position={[Math.cos(a) * r, 0.1 + capa * 0.145, Math.sin(a) * r]}>
                <sphereGeometry args={[0.095, 12, 10]} />
                <Mat c={dulces[i % 5]} r={0.3} />
              </mesh>
            );
          })}
          <mesh position-y={0.44}>
            <cylinderGeometry args={[0.34, 0.34, 0.86, 28, 1, true]} />
            <meshStandardMaterial color="#dff0ff" transparent opacity={0.22} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position-y={0.92} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.13, 28]} />
            <Mat c="#c98d54" />
          </mesh>
        </group>
        {/* taza con bastón */}
        <group position={[0.35, 0.07, 0.05]}>
          <mesh position-y={0.24} castShadow>
            <cylinderGeometry args={[0.24, 0.2, 0.48, 28]} />
            <Mat c="#2f8a63" r={0.3} />
          </mesh>
          <mesh position={[0.26, 0.24, 0]}>
            <torusGeometry args={[0.13, 0.035, 10, 20]} />
            <Mat c="#2f8a63" r={0.3} />
          </mesh>
          <mesh position-y={0.36}>
            <cylinderGeometry args={[0.243, 0.238, 0.06, 28]} />
            <Mat c={HIELO} r={0.3} />
          </mesh>
        </group>
      </group>
      <Bombillas />
    </group>
  );
}

/** Guirnalda que cruza la pared, más caída de un lado. */
function Bombillas() {
  const [geo, luces] = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([[-5, 4.6, -3.5], [-2.6, 4.0, -3.4], [0.2, 4.15, -3.4], [1.8, 4.75, -3.5], [3.6, 4.05, -3.4], [5.6, 4.5, -3.5]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
    return [new THREE.TubeGeometry(c, 90, 0.016, 6), Array.from({ length: 25 }, (_, i) => c.getPoint((i + 0.5) / 25))];
  }, []);
  return (
    <group>
      <mesh geometry={geo}>
        <Mat c="#2c4a3c" />
      </mesh>
      {luces.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 0.12, p.z]} scale={[1, 1.35, 1]}>
          <sphereGeometry args={[0.062, 12, 10]} />
          <meshBasicMaterial color={encendido(['#ffc873', '#ffc873', '#ff8290', '#ffc873', '#86dcb8'][i % 5], 2.3)} />
        </mesh>
      ))}
    </group>
  );
}

/** Luces cálidas de la cocina. */
export function LucesCocina({ sombras }: { sombras: boolean }) {
  return (
    <>
      <hemisphereLight args={['#ffe6d6', '#8a5a62', 1.5]} />
      <directionalLight position={[3.2, 6.5, 6]} intensity={2.3} color="#ffe0bd" castShadow={sombras} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.02} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-5.5, 5.5, 6, -4, 0.5, 20]} />
      </directionalLight>
      {/* luna que entra por la ventana */}
      <pointLight position={[-2.6, 2.4, -2.4]} color="#8fa2ff" intensity={16} distance={8} />
      <pointLight position={[2.4, 3.4, -1.8]} color="#ffb566" intensity={20} distance={9} />
    </>
  );
}

/** La mesa donde se decora: la galleta, sobre su bandeja, apoyada para verla de frente. */
export function Mesa({ g, quien }: { g: Galleta; quien: number }) {
  const bandeja = useRef<THREE.Group>(null);
  const galleta = useRef<THREE.Group>(null);
  const antes = useRef(quien);
  const cambio = useRef(1);
  const crudo = useRef(0);

  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    const b = bandeja.current!;
    b.rotation.y += (Math.sin(t * 0.5) * 0.06 + pointer.x * 0.16 - b.rotation.y) * 0.06;
    // al cambiar de galleta, la nueva entra desde un lado
    if (antes.current !== quien) {
      antes.current = quien;
      cambio.current = 0;
    }
    cambio.current = Math.min(1, cambio.current + Math.min(dt, 0.05) * 2.4);
    const e = 1 - (1 - cambio.current) ** 3;
    galleta.current!.position.x = (1 - e) * (quien ? 3.2 : -3.2);
    galleta.current!.rotation.z = (1 - e) * (quien ? -0.7 : 0.7);
  });

  return (
    <group>
      <Paredes />
      <group ref={bandeja} position={[0, -1.42, 0.15]}>
        <group rotation={[-0.3, 0, 0.035]} position-y={0.02}>
          {/* bandeja de horno con papel */}
          <RoundedBox args={[2.75, 3.25, 0.09]} radius={0.04} position={[0, 1.6, -0.07]} castShadow receiveShadow>
            <Mat c="#b9b6c6" r={0.35} m={0.5} />
          </RoundedBox>
          {[[0, 3.2, 2.85, 0.1], [0, 0, 2.85, 0.1], [-1.4, 1.6, 0.1, 3.3], [1.4, 1.6, 0.1, 3.3]].map(([x, y, w, h], i) => (
            <RoundedBox key={i} args={[w, h, 0.22]} radius={0.045} position={[x, y, -0.01]} castShadow>
              <Mat c="#d2cfdd" r={0.3} m={0.5} />
            </RoundedBox>
          ))}
          <mesh position={[0.02, 1.6, -0.012]} rotation-z={-0.03} receiveShadow>
            <planeGeometry args={[2.45, 2.95]} />
            <Mat c="#f6e8d2" r={0.95} />
          </mesh>
          <group ref={galleta} position={[0, 0, 0]}>
            <group position-y={1.46} key={quien}>
              <Galleta3D g={g} horno={crudo} anima />
            </group>
          </group>
        </group>
      </group>
      <Utensilios />
    </group>
  );
}

/** Pocas cosas, y cada una a su aire. */
function Utensilios() {
  const [estrella, manga] = useMemo(() => {
    const pts = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.15 : 0.33;
      return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r);
    });
    const camino = new THREE.CurvePath<THREE.Vector3>();
    pts.slice(1).forEach((p, i) => camino.add(new THREE.LineCurve3(pts[i], p)));
    return [camino, torno([[0.02, 0], [0.05, 0.03], [0.09, 0.2], [0.2, 0.5], [0.23, 0.72], [0.12, 0.9], [0.09, 0.98], [0.17, 1.12], [0.12, 1.14]], 24)];
  }, []);
  const molde = useMemo(() => new THREE.TubeGeometry(estrella, 160, 0.018, 6, true), [estrella]);
  return (
    <group position-y={-1.47}>
      {/* rodillo */}
      <group position={[-2.15, 0.21, 0.75]} rotation-y={0.5}>
        <mesh rotation-z={Math.PI / 2} castShadow>
          <capsuleGeometry args={[0.2, 1.1, 6, 26]} />
          <Mat c="#dcaa70" r={0.5} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position-x={k * 0.95} rotation-z={Math.PI / 2} castShadow>
            <capsuleGeometry args={[0.07, 0.22, 4, 14]} />
            <Mat c="#a8653a" r={0.5} />
          </mesh>
        ))}
      </group>
      {/* manga pastelera tumbada, con un hilo de glaseado */}
      <group position={[1.62, 0.2, 1.05]} rotation={[0, -0.75, -Math.PI / 2 + 0.12]}>
        <mesh geometry={manga} castShadow>
          <Mat c="#fdf3e6" r={0.45} />
        </mesh>
        <mesh position-y={0.02}>
          <coneGeometry args={[0.055, 0.16, 14]} />
          <Mat c="#c4c3d2" r={0.25} m={0.7} />
        </mesh>
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[1.36 - i * 0.1, 0.03, 1.25 + Math.sin(i * 1.6) * 0.06]} scale={[1, 0.6, 1]}>
          <sphereGeometry args={[0.065 - i * 0.01, 12, 8]} />
          <Mat c={HIELO} r={0.35} />
        </mesh>
      ))}
      <mesh geometry={molde} position={[-1.7, 0.1, 1.65]} rotation-y={0.4} scale={[1, 1, 1]} castShadow>
        <Mat c="#d8d5e4" r={0.25} m={0.7} />
      </mesh>
      {/* gominolas sueltas */}
      {[[2.3, 0.7, 0], [2.52, 0.85, 1], [2.36, 0.98, 2], [-1.05, 1.75, 4]].map(([x, z, k]) => (
        <group key={x} position={[x, 0, z]} rotation-x={-Math.PI / 2}>
          <Gominola c={dulces[k]} r={0.1} />
        </group>
      ))}
      {/* harina espolvoreada */}
      {Array.from({ length: 70 }, (_, i) => (
        <mesh key={i} position={[-1.9 + (azar(i) - 0.5) * 2.2, 0.004, 1.2 + (azar(i + 80) - 0.5) * 1.5]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.012 + azar(i + 40) * 0.05, 8]} />
          <meshStandardMaterial color="#fff8ee" transparent opacity={0.55} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/** El horno encendido: las galletas pasan de crudas a doradas. */
export function Horno3D({ hechas, ms }: { hechas: Galleta[]; ms: number }) {
  const t0 = useRef(performance.now());
  const horno = useRef(0);
  const luz = useRef<THREE.PointLight>(null);
  const resistencias = useRef<THREE.MeshBasicMaterial>(null);
  const grupo = useRef<THREE.Group>(null);
  const mando = useRef<THREE.Group>(null);
  const naranja = useMemo(() => new THREE.Color('#ff6a24'), []);

  useFrame(({ clock }) => {
    const v = Math.min(1, (performance.now() - t0.current) / ms);
    horno.current = THREE.MathUtils.smoothstep(v, 0.1, 0.92);
    const late = 1 + Math.sin(clock.elapsedTime * 5) * 0.08;
    luz.current!.intensity = 7 * Math.min(1, v * 6) * late;
    resistencias.current!.color.copy(naranja).multiplyScalar(0.3 + 1.5 * Math.min(1, v * 5) * late);
    // suben un poco al hornearse
    grupo.current!.children.forEach((c, i) => c.scale.setScalar(0.8 + 0.05 * horno.current + Math.sin(clock.elapsedTime * 2.2 + i) * 0.004));
    mando.current!.rotation.z = -Math.min(1, v * 5) * 2.2;
  });

  const rojo = '#c22c44';
  return (
    <group>
      <Paredes />
      <group position={[0, 0.35, 0]}>
        {/* cuerpo: cuatro piezas alrededor del hueco */}
        {[[0, 1.68, 5, 0.95], [0, -1.62, 5, 0.6], [-2.22, 0.1, 0.56, 3.2], [2.22, 0.1, 0.56, 3.2]].map(([x, y, w, h], i) => (
          <RoundedBox key={i} args={[w, h, 1.9]} radius={0.12} smoothness={4} position={[x, y, 0]} castShadow receiveShadow>
            <Mat c={rojo} r={0.25} />
          </RoundedBox>
        ))}
        <mesh position={[0, -0.02, -0.4]}>
          <boxGeometry args={[4, 2.9, 1.4]} />
          <meshStandardMaterial color="#4a2420" side={THREE.BackSide} roughness={0.7} />
        </mesh>
        <pointLight ref={luz} position={[0, 0.5, 0.75]} color="#ffa65a" intensity={0} distance={6} decay={1.4} />
        {/* rejilla y resistencias */}
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[-1.8 + i * 0.3, -1.08, -0.2]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.02, 0.02, 1.2, 8]} />
            <Mat c="#c9c4cf" r={0.3} m={0.7} />
          </mesh>
        ))}
        {[-1.3, 1.3].map((y, k) => (
          <mesh key={y} position={[0, y, -0.55]} rotation-z={Math.PI / 2}>
            <capsuleGeometry args={[0.04, 3.3, 6, 12]} />
            {k ? <meshBasicMaterial color={encendido('#ff6a24', 1.2)} /> : <meshBasicMaterial ref={resistencias} />}
          </mesh>
        ))}
        <group ref={grupo}>
          {hechas.map((g, i) => (
            <group key={i} position={[i ? 0.92 : -0.92, -0.1 - (i ? 0.03 : 0), -0.25]} rotation={[-0.16, 0, i ? -0.05 : 0.04]} scale={0.8}>
              <Galleta3D g={g} horno={horno} />
            </group>
          ))}
        </group>
        {/* puerta de cristal con tirador */}
        <mesh position={[0, 0, 0.93]}>
          <planeGeometry args={[3.9, 2.75]} />
          <meshStandardMaterial color="#ffb070" transparent opacity={0.035} roughness={0.05} depthWrite={false} />
        </mesh>
        <mesh position={[-0.9, 0.2, 0.95]} rotation-z={-0.5}>
          <planeGeometry args={[0.3, 2.6]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.05} depthWrite={false} />
        </mesh>
        {[[0, 1.32, 4.15, 0.16], [0, -1.32, 4.15, 0.16], [-2, 0, 0.16, 2.8], [2, 0, 0.16, 2.8]].map(([x, y, w, h], i) => (
          <RoundedBox key={i} args={[w, h, 0.14]} radius={0.05} position={[x, y, 0.96]}>
            <Mat c="#f1dcc0" r={0.35} />
          </RoundedBox>
        ))}
        <mesh position={[0, 1.33, 1.22]} rotation-z={Math.PI / 2} castShadow>
          <capsuleGeometry args={[0.065, 2.6, 6, 16]} />
          <Mat c="#e8b45c" r={0.25} m={0.6} />
        </mesh>
        {[-1.2, 1.2].map((x) => (
          <mesh key={x} position={[x, 1.33, 1.08]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.05, 0.05, 0.28, 12]} />
            <Mat c="#e8b45c" r={0.25} m={0.6} />
          </mesh>
        ))}
        {/* mandos y piloto */}
        {[-1.85, -1.15, 1.75].map((x, i) => (
          <group key={x} position={[x, 1.82, 0.98]}>
            <group ref={i === 0 ? mando : undefined} rotation-z={i * 0.7}>
              <mesh rotation-x={Math.PI / 2} castShadow>
                <cylinderGeometry args={[0.17, 0.2, 0.14, 28]} />
                <Mat c="#f6e8d2" r={0.3} />
              </mesh>
              <RoundedBox args={[0.05, 0.28, 0.07]} radius={0.02} position-z={0.09}>
                <Mat c={rojo} r={0.3} />
              </RoundedBox>
            </group>
          </group>
        ))}
        <RoundedBox args={[1.5, 0.42, 0.08]} radius={0.04} position={[0.35, 1.84, 0.95]}>
          <Mat c="#2a1722" r={0.2} />
        </RoundedBox>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[-0.15 + i * 0.25, 1.84, 1.0]}>
            <circleGeometry args={[0.055, 16]} />
            <meshBasicMaterial color={encendido('#ffb04a', 2)} />
          </mesh>
        ))}
        <Luz p={[0, -0.6, 1.3]} color="#ff8a3c" t={7} o={0.06} />
      </group>
    </group>
  );
}
