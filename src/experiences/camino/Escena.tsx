import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { azar } from '../cielo';
import { Lugares, Luz, texBrillo } from './Lugares';
import { FIN, cota, curva, geoAsfalto, geoRayas, geoSuelo, rumbo } from './terreno';

/** Paseo en curso: de `de` a `a` (distancias) desde el instante `t0`, en `ms`. */
export type Paseo = { de: number; a: number; t0: number; ms: number };

/** Arranca y frena suave, y entre medias va a paso constante. */
const ritmo = (t: number) => {
  const a = 0.14;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < a) return (t * t) / (2 * a * (1 - a));
  if (t > 1 - a) return 1 - (1 - t) ** 2 / (2 * a * (1 - a));
  return (t - a / 2) / (1 - a);
};

/* ─────────────── Los dos, de espaldas ─────────────── */

type Ropa = { abrigo: string; gorro: string; bufanda: string; pelo: string; melena?: boolean; alto: number; lado: 1 | -1 };

function Persona({ ropa, paso, maleta }: { ropa: Ropa; paso: MutableRefObject<{ fase: number; marcha: number }>; maleta?: boolean }) {
  const cuerpo = useRef<THREE.Group>(null);
  const piernas = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const fuera = useRef<THREE.Group>(null);
  const cola = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const { fase, marcha } = paso.current;
    const f = fase + (ropa.lado > 0 ? 0 : 0.5);
    const v = Math.sin(f) * 0.62 * marcha;
    piernas[0].current!.rotation.x = v;
    piernas[1].current!.rotation.x = -v;
    // parados, respiran
    cuerpo.current!.position.y = Math.abs(Math.cos(f)) * 0.07 * marcha + Math.sin(clock.elapsedTime * 1.8 + ropa.lado) * 0.012;
    cuerpo.current!.rotation.z = Math.sin(f) * 0.035 * marcha;
    if (!maleta) fuera.current!.rotation.x = v * 0.8;
    cola.current!.rotation.x = 0.15 + marcha * 0.55 + Math.sin(clock.elapsedTime * 7) * 0.12 * (0.3 + marcha);
  });

  const { lado } = ropa;
  return (
    <group position-x={lado * 0.42} scale={ropa.alto}>
      {[-0.13, 0.13].map((x, i) => (
        <group key={x} ref={piernas[i]} position={[x, 0.72, 0]}>
          <mesh position-y={-0.3}>
            <cylinderGeometry args={[0.095, 0.085, 0.62, 8]} />
            <meshLambertMaterial color="#2c2947" />
          </mesh>
          <mesh position={[0, -0.63, -0.05]}>
            <boxGeometry args={[0.18, 0.16, 0.32]} />
            <meshLambertMaterial color="#6d4334" />
          </mesh>
        </group>
      ))}
      <group ref={cuerpo}>
        <mesh position-y={1.03}>
          <cylinderGeometry args={[0.22, 0.34, 0.78, 12]} />
          <meshLambertMaterial color={ropa.abrigo} />
        </mesh>
        <mesh position-y={1.4}>
          <sphereGeometry args={[0.225, 12, 8]} />
          <meshLambertMaterial color={ropa.abrigo} />
        </mesh>
        <mesh position-y={1.54} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.16, 0.075, 8, 14]} />
          <meshLambertMaterial color={ropa.bufanda} />
        </mesh>
        {/* extremo de la bufanda, que ondea */}
        <group position={[lado * (ropa.melena ? 0.2 : 0.08), 1.52, 0.2]}>
          <mesh ref={cola} >
            <boxGeometry args={[0.13, 0.62, 0.035]} />
            <meshLambertMaterial color={ropa.bufanda} />
          </mesh>
        </group>
        <mesh position-y={1.79}>
          <sphereGeometry args={[0.2, 14, 10]} />
          <meshLambertMaterial color="#f0c3a4" />
        </mesh>
        <mesh position={[0, 1.77, 0.045]}>
          <sphereGeometry args={[0.195, 14, 10]} />
          <meshLambertMaterial color={ropa.pelo} />
        </mesh>
        {ropa.melena && (
          <mesh position={[0, 1.46, 0.17]} scale={[1, 1, 0.42]}>
            <capsuleGeometry args={[0.185, 0.46, 4, 12]} />
            <meshLambertMaterial color={ropa.pelo} />
          </mesh>
        )}
        <mesh position-y={1.84}>
          <sphereGeometry args={[0.225, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshLambertMaterial color={ropa.gorro} />
        </mesh>
        <mesh position-y={1.81} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.215, 0.045, 6, 16]} />
          <meshLambertMaterial color="#fffaf0" />
        </mesh>
        <mesh position-y={2.1}>
          <sphereGeometry args={[0.085, 8, 6]} />
          <meshLambertMaterial color="#fffaf0" />
        </mesh>
        {/* brazo de dentro: se dan la mano */}
        <group position={[-lado * 0.23, 1.38, 0]} rotation-z={-lado * 0.24}>
          <mesh position-y={-0.29}>
            <cylinderGeometry args={[0.075, 0.065, 0.6, 8]} />
            <meshLambertMaterial color={ropa.abrigo} />
          </mesh>
          <mesh position-y={-0.62}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshLambertMaterial color={ropa.bufanda} />
          </mesh>
        </group>
        {/* brazo de fuera: balancea o tira de la maleta */}
        <group ref={fuera} position={[lado * 0.25, 1.38, 0]} rotation={[maleta ? -0.55 : 0, 0, lado * 0.14]}>
          <mesh position-y={-0.29}>
            <cylinderGeometry args={[0.075, 0.065, 0.6, 8]} />
            <meshLambertMaterial color={ropa.abrigo} />
          </mesh>
          <mesh position-y={-0.62}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshLambertMaterial color={ropa.bufanda} />
          </mesh>
        </group>
      </group>
      {maleta && (
        <group position={[lado * 0.38, 0.5, 0.62]} rotation-x={0.4}>
          <mesh>
            <boxGeometry args={[0.42, 0.66, 0.24]} />
            <meshLambertMaterial color="#e7a93a" />
          </mesh>
          {[-0.12, 0.12].map((x) => (
            <mesh key={x} position={[x, 0, 0.125]}>
              <boxGeometry args={[0.03, 0.6, 0.02]} />
              <meshLambertMaterial color="#a8701c" />
            </mesh>
          ))}
          <mesh position-y={0.5}>
            <boxGeometry args={[0.2, 0.42, 0.03]} />
            <meshLambertMaterial color="#3a3350" />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ─────────────── Cielo que cambia de atardecer a noche ─────────────── */

const cielos = [
  { arriba: '#3d2b63', abajo: '#e58f74' },
  { arriba: '#231d50', abajo: '#a55f86' },
  { arriba: '#11122f', abajo: '#4a4585' },
  { arriba: '#0e0f2b', abajo: '#443a78' },
  { arriba: '#100e2c', abajo: '#51396f' },
  { arriba: '#15102f', abajo: '#74456f' },
].map((c) => ({ arriba: new THREE.Color(c.arriba), abajo: new THREE.Color(c.abajo) }));

function Cielo({ dist }: { dist: MutableRefObject<number> }) {
  const grupo = useRef<THREE.Group>(null);
  const estrellas = useRef<THREE.PointsMaterial>(null);
  const { scene, camera } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader:
          'uniform vec3 arriba; uniform vec3 abajo; varying vec3 p; void main(){ gl_FragColor = vec4(mix(abajo, arriba, smoothstep(-.02,.55,p.y)),1.);\n#include <colorspace_fragment>\n}',
      }),
    [],
  );
  const puntos = useMemo(() => {
    const a = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      const az = azar(i * 2 + 1) * Math.PI * 2;
      const el = 0.12 + azar(i * 2 + 2) * 1.3;
      a.set([Math.cos(az) * Math.cos(el) * 150, Math.sin(el) * 150, Math.sin(az) * Math.cos(el) * 150], i * 3);
    }
    return a;
  }, []);

  useFrame(() => {
    const v = THREE.MathUtils.clamp((dist.current / FIN) * (cielos.length - 1), 0, cielos.length - 1.001);
    const i = Math.floor(v);
    mat.uniforms.arriba.value.lerpColors(cielos[i].arriba, cielos[i + 1].arriba, v - i);
    mat.uniforms.abajo.value.lerpColors(cielos[i].abajo, cielos[i + 1].abajo, v - i);
    (scene.fog as THREE.Fog | null)?.color.copy(mat.uniforms.abajo.value);
    grupo.current!.position.copy(camera.position);
    estrellas.current!.opacity = THREE.MathUtils.clamp(v * 0.7, 0.1, 1);
  });

  return (
    <group ref={grupo}>
      <mesh material={mat} renderOrder={-2}>
        <sphereGeometry args={[170, 24, 16]} />
      </mesh>
      <points renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[puntos, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={estrellas} size={1.7} sizeAttenuation={false} color="#fff6e0" transparent depthWrite={false} fog={false} />
      </points>
      <mesh position={[34, 62, -120]}>
        <circleGeometry args={[5, 28]} />
        <meshBasicMaterial color="#fdeccb" fog={false} />
      </mesh>
      <Luz p={[34, 62, -121]} t={38} o={0.35} />
    </group>
  );
}

function Copos({ dist }: { dist: MutableRefObject<number> }) {
  const ref = useRef<THREE.Points>(null);
  const n = 420;
  const caja = 26;
  const datos = useMemo(() => Float32Array.from({ length: n * 3 }, (_, i) => azar(i + 1) * caja), []);
  const pos = useMemo(() => new Float32Array(n * 3), []);
  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime;
    // cada copo vive en una caja que se repite alrededor de la cámara: al andar, se quedan atrás
    const vuelta = (v: number, c: number) => c + THREE.MathUtils.euclideanModulo(v - c, caja) - caja / 2;
    for (let i = 0; i < n; i++) {
      pos[i * 3] = vuelta(datos[i * 3] + Math.sin(t * 0.7 + i) * 0.5, camera.position.x);
      pos[i * 3 + 1] = vuelta(datos[i * 3 + 1] - t * (1 + (i % 5) * 0.18), camera.position.y);
      pos[i * 3 + 2] = vuelta(datos[i * 3 + 2], -dist.current - 4);
    }
    ref.current!.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial map={texBrillo()} size={0.2} color="#ffffff" transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

/* ─────────────── Movimiento: pareja y cámara ─────────────── */

function Marcha({ paseo, dist }: { paseo: MutableRefObject<Paseo>; dist: MutableRefObject<number> }) {
  const pareja = useRef<THREE.Group>(null);
  const paso = useRef({ fase: 0, marcha: 0 });
  const cam = useRef({ marcha: 0, lista: false });
  const mira = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size, clock }, dt) => {
    const { de, a, t0, ms } = paseo.current;
    const t = ms > 0 ? (performance.now() - t0) / ms : 1;
    const s = de + (a - de) * ritmo(t);
    const andando = t < 1;
    const avance = s - dist.current;
    dist.current = s;
    paso.current.fase += Math.min(Math.abs(avance), 1) * 2.25;
    const objetivo = andando ? 1 : 0;
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 5);
    paso.current.marcha += (objetivo - paso.current.marcha) * k;

    pareja.current!.position.set(curva(s), cota(s) + 0.05, -s);
    pareja.current!.rotation.y = rumbo(s);

    // la cámara va detrás; al parar se acerca un poco y deja sitio a la tarjeta
    const c = cam.current;
    if (!c.lista) {
      c.marcha = objetivo;
      c.lista = true;
    }
    c.marcha += (objetivo - c.marcha) * (1 - Math.exp(-Math.min(dt, 0.1) * 2.2));
    const m = c.marcha;
    const vertical = size.height > size.width;
    const atras = THREE.MathUtils.lerp(vertical ? 10.5 : 6, 5.6, m);
    const sc = s - atras;
    const vaiven = clock.elapsedTime * 0.25;
    camera.position.set(
      curva(sc) + Math.sin(vaiven) * 0.35 + 0.5,
      Math.max(cota(sc), cota(s) - 0.6) + THREE.MathUtils.lerp(vertical ? 3.6 : 2.9, 2.5, m) + Math.abs(Math.cos(paso.current.fase)) * 0.045 * m,
      -sc,
    );
    mira.set(THREE.MathUtils.lerp(curva(s), curva(s + 7), 0.65), cota(s + 5) + 1.7, -(s + 5));
    camera.lookAt(mira);
    const p = camera as THREE.PerspectiveCamera;
    p.fov = vertical ? 62 : 46;
    const q = 1 - m;
    p.setViewOffset(size.width, size.height, vertical ? 0 : size.width * 0.16 * q, vertical ? size.height * 0.25 * q : 0, size.width, size.height);
  }, -1);

  return (
    <group ref={pareja}>
      <Persona ropa={{ abrigo: '#39405f', gorro: '#d8435a', bufanda: '#d8435a', pelo: '#3d2a24', alto: 1, lado: -1 }} paso={paso} maleta />
      <Persona ropa={{ abrigo: '#ecd2bd', gorro: '#3f8a64', bufanda: '#cf9f45', pelo: '#5a3524', melena: true, alto: 0.94, lado: 1 }} paso={paso} />
      <mesh position-y={0.02} rotation-x={-Math.PI / 2} scale={[1.5, 0.8, 1]}>
        <circleGeometry args={[0.7, 20]} />
        <meshBasicMaterial color="#000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Suelo() {
  const [suelo, asfalto, rayas] = useMemo(() => [geoSuelo(), geoAsfalto(), geoRayas()], []);
  return (
    <>
      <mesh geometry={suelo}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      <mesh geometry={asfalto}>
        <meshLambertMaterial color="#3b3556" />
      </mesh>
      <mesh geometry={rayas}>
        <meshBasicMaterial color="#f5ead8" />
      </mesh>
    </>
  );
}

export function Escena({ paseo }: { paseo: MutableRefObject<Paseo> }) {
  const dist = useRef(paseo.current.a);
  return (
    <Canvas flat dpr={[1, 1.75]} camera={{ fov: 55, near: 0.1, far: 400 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      <fog attach="fog" args={['#a55f86', 16, 95]} />
      <hemisphereLight args={['#cdd3ff', '#6a4a78', 1.9]} />
      <directionalLight position={[8, 14, 6]} intensity={1.3} color="#ffe2c4" />
      <Marcha paseo={paseo} dist={dist} />
      <Cielo dist={dist} />
      <Suelo />
      <Lugares />
      <Copos dist={dist} />
    </Canvas>
  );
}
