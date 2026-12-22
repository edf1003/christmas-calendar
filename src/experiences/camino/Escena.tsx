import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { azar } from '../cielo';
import { quality, type Quality } from '../londres/config';
import { Lugares, Luz, encendido, farolas, texBrillo } from './Lugares';
import { Pareja, type Paso } from './Pareja';
import { FIN, cota, curva, geoAsfalto, geoRayas, geoSuelo, rumbo } from './terreno';
import { asfalto, granoNieve } from './texturas';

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

/* ─────────────── Cielo que cambia de atardecer a noche ─────────────── */

// una entrada por parada: cielo, luz principal (sol que se pone, luego luna) y relleno
const cielos = [
  { arriba: '#4a3478', medio: '#c9647c', abajo: '#ffb07c', sol: '#ffb27a', fuerza: 2.7 },
  { arriba: '#2a2360', medio: '#7d4a86', abajo: '#e0869a', sol: '#ffb5a0', fuerza: 1.9 },
  { arriba: '#10143a', medio: '#2f3676', abajo: '#6f6bb0', sol: '#b9c6ff', fuerza: 1.7 },
  { arriba: '#0d1034', medio: '#2b2d6a', abajo: '#6a5fa6', sol: '#aebcff', fuerza: 1.5 },
  { arriba: '#100f34', medio: '#372c68', abajo: '#80619c', sol: '#b9bdff', fuerza: 1.5 },
  { arriba: '#17113a', medio: '#4a2f68', abajo: '#a8688c', sol: '#c9bdff', fuerza: 1.5 },
].map((c) => ({ arriba: new THREE.Color(c.arriba), medio: new THREE.Color(c.medio), abajo: new THREE.Color(c.abajo), sol: new THREE.Color(c.sol), fuerza: c.fuerza }));

/** Tramo del día en que estamos: entre qué dos cielos y cuánto. */
const momento = (dist: number) => {
  const v = THREE.MathUtils.clamp((dist / FIN) * (cielos.length - 1), 0, cielos.length - 1.001);
  const i = Math.floor(v);
  return { v, a: cielos[i], b: cielos[i + 1], t: v - i };
};

/** Silueta de sierra en el horizonte. */
function geoHorizonte(radio: number, alto: number, semilla: number) {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = 220;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const h = alto * (0.35 + 0.3 * Math.abs(Math.sin(a * 5 + semilla)) + 0.22 * Math.abs(Math.sin(a * 13 + semilla * 2)) + 0.13 * Math.abs(Math.sin(a * 31 + semilla)));
    pos.push(Math.cos(a) * radio, -20, Math.sin(a) * radio, Math.cos(a) * radio, h, Math.sin(a) * radio);
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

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
        uniforms: { arriba: { value: new THREE.Color() }, medio: { value: new THREE.Color() }, abajo: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `
          uniform vec3 arriba; uniform vec3 medio; uniform vec3 abajo; varying vec3 p;
          float ruido(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
          float suave(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f);
            return mix(mix(ruido(i), ruido(i+vec2(1,0)), f.x), mix(ruido(i+vec2(0,1)), ruido(i+vec2(1,1)), f.x), f.y); }
          void main(){
            float y = p.y;
            vec3 c = mix(abajo, medio, smoothstep(.0, .22, y));
            c = mix(c, arriba, smoothstep(.16, .62, y));
            // nubes finas y alargadas cerca del horizonte
            vec2 q = vec2(atan(p.x, -p.z) * 5., y * 26.);
            float n = suave(q) * .55 + suave(q * 2.3 + 4.) * .3 + suave(q * 5.1) * .15;
            float nube = smoothstep(.52, .8, n) * smoothstep(.03, .1, y) * (1. - smoothstep(.2, .42, y));
            c = mix(c, abajo * 1.12, nube * .55);
            gl_FragColor = vec4(c + (ruido(gl_FragCoord.xy) - .5) / 255., 1.);
          }`,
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

  const lejos = useMemo(() => [geoHorizonte(160, 19, 1.3), geoHorizonte(150, 10, 4.1)], []);
  const lomas = [useRef<THREE.MeshBasicMaterial>(null), useRef<THREE.MeshBasicMaterial>(null)];

  useFrame(() => {
    const { v, a, b, t } = momento(dist.current);
    const u = mat.uniforms;
    u.arriba.value.lerpColors(a.arriba, b.arriba, t);
    u.medio.value.lerpColors(a.medio, b.medio, t);
    u.abajo.value.lerpColors(a.abajo, b.abajo, t);
    // la bruma se tiñe del horizonte
    (scene.fog as THREE.Fog | null)?.color.lerpColors(u.abajo.value, u.medio.value, 0.4);
    lomas[0].current!.color.lerpColors(u.abajo.value, u.medio.value, 0.55);
    lomas[1].current!.color.lerpColors(u.abajo.value, u.medio.value, 0.95);
    grupo.current!.position.copy(camera.position);
    estrellas.current!.opacity = THREE.MathUtils.clamp((v - 0.4) * 0.8, 0, 1);
  });

  return (
    <group ref={grupo}>
      <mesh material={mat} renderOrder={-2}>
        <sphereGeometry args={[170, 40, 24]} />
      </mesh>
      {lejos.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={-1 + i * 0.1}>
          <meshBasicMaterial ref={lomas[i]} fog={false} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <points renderOrder={-1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[puntos, 3]} />
        </bufferGeometry>
        <pointsMaterial ref={estrellas} size={1.7} sizeAttenuation={false} color="#fff6e0" transparent depthWrite={false} fog={false} />
      </points>
      {/* luna, a un lado */}
      <mesh position={[40, 58, -120]} renderOrder={-1}>
        <circleGeometry args={[4.6, 48]} />
        <meshBasicMaterial color={encendido('#fff0d2', 1.25)} fog={false} />
      </mesh>
      <Luz p={[40, 58, -121]} t={44} o={0.28} niebla={false} />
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

function Marcha({ paseo, dist, sombras }: { paseo: MutableRefObject<Paseo>; dist: MutableRefObject<number>; sombras: boolean }) {
  const pareja = useRef<THREE.Group>(null);
  const paso = useRef<Paso>({ fase: 0, marcha: 0 });
  const sol = useRef<THREE.DirectionalLight>(null);
  const focos = [useRef<THREE.PointLight>(null), useRef<THREE.PointLight>(null)];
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

    // el sol y su sombra acompañan a la pareja
    const { a: c1, b: c2, t: tc } = momento(s);
    const l = sol.current!;
    l.color.lerpColors(c1.sol, c2.sol, tc);
    l.intensity = THREE.MathUtils.lerp(c1.fuerza, c2.fuerza, tc);
    l.position.set(curva(s) + 17, cota(s) + 15, -s - 1);
    l.target.position.set(curva(s) - 1, cota(s), -s - 8);
    l.target.updateMatrixWorld();
    // solo dan luz de verdad las dos farolas más cercanas
    const cerca = [...farolas].sort((p, q) => Math.abs(p.s - s - 2) - Math.abs(q.s - s - 2));
    focos.forEach((f, i) => f.current!.position.set(...cerca[i].foco));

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
    <>
      <group ref={pareja}>
        <Pareja paso={paso} />
      </group>
      <directionalLight ref={sol} castShadow={sombras} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-24, 24, 24, -24, 0.5, 70]} />
      </directionalLight>
      {focos.map((f, i) => (
        <pointLight key={i} ref={f} color="#ffb45c" intensity={26} distance={13} decay={1.8} />
      ))}
    </>
  );
}

function Suelo() {
  const [suelo, via, rayas, grano, piso] = useMemo(() => [geoSuelo(), geoAsfalto(), geoRayas(), granoNieve(), asfalto()], []);
  return (
    <>
      <mesh geometry={suelo} receiveShadow>
        <meshStandardMaterial vertexColors bumpMap={grano} bumpScale={1.6} roughness={0.92} />
      </mesh>
      <mesh geometry={via} receiveShadow>
        <meshStandardMaterial map={piso} roughness={0.62} />
      </mesh>
      <mesh geometry={rayas} receiveShadow>
        <meshStandardMaterial color="#e9e2d6" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

export function Escena({ paseo }: { paseo: MutableRefObject<Paseo> }) {
  const dist = useRef(paseo.current.a);
  // empieza según el dispositivo y baja sola si no va fluido
  // (para revisar una calidad concreta: ?calidad=alta en la dirección)
  const fija = new URLSearchParams(location.search).get('calidad') as Quality | null;
  const [q, setQ] = useState<Quality>(fija ?? quality());
  const bajar = () => !fija && setQ((v) => (v === 'alta' ? 'media' : 'baja'));
  return (
    <Canvas
      flat
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={q === 'baja' ? 1 : [1, q === 'alta' ? 2 : 1.6]}
      camera={{ fov: 55, near: 0.1, far: 400 }}
      gl={{ antialias: false, stencil: false, powerPreference: 'high-performance' }}
    >
      <PerformanceMonitor onDecline={bajar} />
      <fog attach="fog" args={['#a55f86', 18, 120]} />
      <hemisphereLight args={['#c3caff', '#a987b8', 2.1]} />
      {/* contraluz para recortar las siluetas */}
      <directionalLight position={[-10, 8, -14]} intensity={0.75} color="#c79cff" />
      <Marcha paseo={paseo} dist={dist} sombras={q !== 'baja'} />
      <Cielo dist={dist} />
      <Suelo />
      <Lugares />
      <Copos dist={dist} />
      <EffectComposer multisampling={0} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.25} radius={0.72} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        <Vignette darkness={0.42} offset={0.25} />
        {q === 'baja' ? <></> : <SMAA />}
      </EffectComposer>
    </Canvas>
  );
}
