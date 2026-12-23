import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { torno } from '../../experiences/camino/formas';
import { postura, T } from './guion';
import { matriz, mezclar, pintarLed, type Matriz } from './led';

const PIEL = '#f0bf9d';
const CAMISETA = '#e9b93c';
const NEGRO = '#1c1a2b';
const LARGO_BRAZO = 0.45;
const LARGO_PIERNA = 0.375;

const Mat = ({ c, r = 0.8 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;

const Y = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();
const polo = new THREE.Vector3();
const codo = new THREE.Vector3();

/** Coloca un hueso (malla de alto 1, centrada) entre dos puntos. */
function hueso(m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, largo: number) {
  dir.subVectors(b, a);
  const l = dir.length() || 1e-4;
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, dir.divideScalar(l));
  m.scale.set(1, l / largo, 1);
}

/** Dos huesos de largo `l` entre `a` y `b`; la articulación se dobla hacia `hacia`. */
function articular(a: THREE.Vector3, b: THREE.Vector3, l: number, hacia: THREE.Vector3) {
  dir.subVectors(b, a);
  const d = Math.min(dir.length(), l * 2 * 0.999);
  dir.normalize();
  polo.copy(hacia).addScaledVector(dir, -hacia.dot(dir)).normalize();
  return codo.addVectors(a, b).multiplyScalar(0.5).addScaledVector(polo, Math.sqrt(Math.max(0, l * l - (d * d) / 4)));
}

const arco = (p: [number, number, number][], g: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 18, g, 8);

/** Empuja la camiseta hacia delante a la altura de la tripa. */
function conBarriga(g: THREE.BufferGeometry) {
  g.rotateY(Math.PI); // la costura, a la espalda
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (z > 0) p.setZ(i, z + 0.13 * Math.exp(-(((y - 1.0) / 0.14) ** 2)) * (z / 0.27) ** 1.5 * Math.exp(-((x / 0.24) ** 2)));
  }
  g.computeVertexNormals();
  // en los polos la normal sale nula, y una normal nula pinta la pantalla de negro
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** El cartel del cuarto árbitro. La textura se repinta solo cuando cambian los puntos. */
function Cartel({ reloj }: { reloj: MutableRefObject<number> }) {
  const COLS = 40;
  const FILAS = 21;
  const { lienzo, tex, m } = useMemo(() => {
    const lienzo = document.createElement('canvas');
    lienzo.width = 800;
    lienzo.height = 420;
    const tex = new THREE.CanvasTexture(lienzo);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return { lienzo, tex, m: {} as Record<string, Matriz> };
  }, []);
  const ultimo = useRef(-1);

  useEffect(() => {
    const cargar = () => {
      for (const s of ['', '+7', '+8']) m[s] = matriz(s, COLS, FILAS, 1.28);
      ultimo.current = -1;
    };
    cargar();
    document.fonts.load('700 40px "DM Sans"').then(cargar, () => undefined);
    return () => tex.dispose();
  }, [m, tex]);

  useFrame(() => {
    const t = reloj.current;
    // 0–1 mientras cambia; al encender por primera vez, además parpadea
    const [desde, a, b] = t < T.ocho ? [T.siete, '', '+7'] : [T.ocho, '+7', '+8'];
    let p = Math.min(1, Math.max(0, (t - desde) / 0.5));
    if (b === '+7' && p > 0 && p < 1 && Math.sin(t * 70) > 0.35) p = 0;
    const clave = Math.round(p * 24) + (b === '+8' ? 100 : 0);
    if (clave === ultimo.current || !m[a]) return;
    ultimo.current = clave;
    pintarLed(lienzo.getContext('2d')!, 800, 420, mezclar(m[a], m[b], p), COLS, FILAS, '#8dffbb');
    tex.needsUpdate = true;
  });

  return (
    <group>
      <RoundedBox args={[1.36, 0.8, 0.09]} radius={0.05} smoothness={3} castShadow>
        <Mat c="#23212f" r={0.45} />
      </RoundedBox>
      <mesh position-z={0.048}>
        <planeGeometry args={[1.24, 0.65]} />
        <meshBasicMaterial map={tex} color={[1.7, 1.7, 1.7]} toneMapped={false} />
      </mesh>
      {/* filo dorado y asas */}
      <mesh position={[0, -0.36, 0.05]}>
        <planeGeometry args={[1.2, 0.012]} />
        <meshBasicMaterial color="#e7c477" />
      </mesh>
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 0.5, -0.405, 0.02]} rotation-z={Math.PI / 2}>
          <capsuleGeometry args={[0.028, 0.2, 4, 10]} />
          <Mat c="#4a4660" r={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Silbato() {
  return (
    <group scale={0.9}>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.04, 0.04, 0.045, 18]} />
        <meshStandardMaterial color="#f0c758" roughness={0.25} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.02, -0.05]}>
        <boxGeometry args={[0.04, 0.026, 0.08]} />
        <meshStandardMaterial color="#f0c758" roughness={0.25} metalness={0.7} />
      </mesh>
    </group>
  );
}

export function Arbitro({ reloj }: { reloj: MutableRefObject<number> }) {
  const raiz = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const cartel = useRef<THREE.Group>(null);
  const recuadro = useRef<THREE.Group>(null);
  const cejas = useRef<THREE.Group>(null);
  const ojos = useRef<THREE.Group>(null);
  const sonrisa = useRef<THREE.Mesh>(null);
  const oh = useRef<THREE.Mesh>(null);
  const bigote = useRef<THREE.Group>(null);
  const mofletes = useRef<THREE.Group>(null);
  const pito = useRef<THREE.Group>(null);
  const luz = useRef<THREE.Mesh>(null);
  const partes = useRef<Record<string, THREE.Object3D | null>>({});
  const p = (k: string) => (o: THREE.Object3D | null) => void (partes.current[k] = o);

  const geo = useMemo(
    () => ({
      camiseta: conBarriga(torno([[0.02, 0.84], [0.25, 0.85], [0.272, 0.95], [0.276, 1.1], [0.27, 1.25], [0.262, 1.37], [0.2, 1.47], [0.1, 1.53], [0, 1.54]], 48)),
      cadera: torno([[0, 0.7], [0.2, 0.71], [0.25, 0.79], [0.258, 0.88], [0.24, 0.92], [0, 0.93]], 28),
      sonrisa: arco([[-0.075, 0, 0], [-0.035, -0.022, 0.012], [0, -0.028, 0.015], [0.035, -0.022, 0.012], [0.075, 0, 0]], 0.0095),
      ceja: arco([[-0.045, -0.004, -0.006], [0, 0.012, 0.004], [0.045, -0.006, -0.008]], 0.0125),
      bigote: arco([[0, 0.006, 0.012], [0.045, 0.012, 0.008], [0.09, -0.006, -0.018], [0.125, 0.02, -0.05]], 0.021),
      brazo: new THREE.CapsuleGeometry(0.062, LARGO_BRAZO, 5, 14),
      manga: new THREE.CylinderGeometry(0.084, 0.102, LARGO_BRAZO * 0.62, 18),
      muslo: new THREE.CapsuleGeometry(0.084, LARGO_PIERNA, 5, 14),
      pantalon: new THREE.CylinderGeometry(0.125, 0.14, LARGO_PIERNA * 0.8, 20),
      media: new THREE.CapsuleGeometry(0.077, LARGO_PIERNA * 0.86, 5, 14),
      calva: torno([[0.22, -0.13], [0.252, -0.07], [0.266, 0], [0.258, 0.06], [0.228, 0.1]], 40),
    }),
    [],
  );

  const tmp = useMemo(() => ({ h: new THREE.Vector3(), c: new THREE.Vector3(), hacia: new THREE.Vector3() }), []);

  useFrame(() => {
    const t = reloj.current;
    const s = postura(t);
    const q = partes.current;
    raiz.current!.position.set(s.x, s.salto - s.agacha, 0);
    raiz.current!.rotation.y = s.giro;
    const tr = torso.current!;
    tr.rotation.set(s.inclina, 0, s.ladea);

    // brazos: hombro → codo → mano, en el espacio del torso
    for (const l of [-1, 1] as const) {
      const hombro = tmp.h.set(l * 0.27, 1.38, 0);
      const mano = l < 0 ? s.manoD : s.manoI;
      const alto = mano.y > 1.5;
      const c = tmp.c.copy(articular(hombro, mano, LARGO_BRAZO, tmp.hacia.set(l * (alto ? 1 : 0.55), alto ? -0.35 : -0.25, alto ? 0.12 : -0.75)));
      hueso(q[`b${l}`]!, hombro, c, LARGO_BRAZO);
      hueso(q[`a${l}`]!, c, mano, LARGO_BRAZO);
      q[`m${l}`]!.position.copy(mano);
    }
    // piernas: los pies se quedan en el suelo aunque el cuerpo baje
    for (const l of [-1, 1] as const) {
      const f = s.fase + (l > 0 ? Math.PI : 0);
      const cadera = tmp.h.set(l * 0.12, 0.76, 0);
      const pie = new THREE.Vector3(
        l * (0.15 + s.agacha * 0.25),
        0.09 + Math.max(0, Math.cos(f)) * 0.3 * s.marcha + s.agacha * (1 - s.marcha),
        Math.sin(f) * 0.44 * s.marcha + (s.inclina < -0.1 ? 0.12 : 0),
      );
      const rodilla = tmp.c.copy(articular(cadera, pie, LARGO_PIERNA, tmp.hacia.set(l * 0.12, 0, 1)));
      hueso(q[`p${l}`]!, cadera, rodilla, LARGO_PIERNA);
      hueso(q[`g${l}`]!, rodilla, pie, LARGO_PIERNA);
      q[`f${l}`]!.position.copy(pie);
      q[`f${l}`]!.rotation.x = Math.max(0, -Math.sin(f)) * 0.7 * s.marcha;
    }

    cabeza.current!.rotation.set(...s.cabeza);
    const guino = Math.sin(t * 1.9) > 0.985 ? 0.12 : 1;
    ojos.current!.scale.y = s.ojos * guino;
    ojos.current!.scale.x = 1 + (s.ojos - 1) * 0.12;
    cejas.current!.position.y = s.cejas * 0.032;
    sonrisa.current!.visible = s.boca > 0.1 && s.mofletes < 0.05;
    sonrisa.current!.scale.setScalar(0.7 + Math.max(0, s.boca) * 0.6);
    oh.current!.visible = s.boca < -0.15;
    oh.current!.scale.setScalar(Math.max(0.01, -s.boca));
    bigote.current!.position.y = s.boca * 0.012 + s.mofletes * 0.008 + Math.sin(t * 60) * 0.002 * s.mofletes;
    mofletes.current!.scale.setScalar(0.4 + s.mofletes * 0.75 + Math.sin(t * 50) * 0.02 * s.mofletes);

    // el silbato cuelga del cuello hasta que la mano lo lleva a la boca
    pito.current!.position.set(0, 1.2, 0.292).lerp(tmp.h.set(0, 1.68, 0.335), s.silbato > 0.55 ? 1 : 0);
    (luz.current!.material as THREE.MeshBasicMaterial).color.setScalar(1).setRGB(...((t > T.pinganillo && t < T.lanza && Math.sin(t * 22) > 0 ? [3.4, 0.5, 0.5] : [0.25, 0.05, 0.05]) as [number, number, number]));

    const g = cartel.current!;
    g.visible = s.cartel.escala > 0.05;
    g.position.copy(s.cartel.pos);
    g.rotation.set(...s.cartel.rot);
    g.scale.setScalar(Math.max(0.01, s.cartel.escala));

    // trazo del VAR: medio lado superior, lateral y medio lado inferior, en espejo
    const r = recuadro.current!;
    r.visible = s.recuadro > 0.01;
    const k = [Math.min(1, s.recuadro / 0.34), Math.min(1, Math.max(0, (s.recuadro - 0.34) / 0.33)), Math.min(1, Math.max(0, (s.recuadro - 0.67) / 0.33))];
    r.children.forEach((o, i) => {
      const l = i < 3 ? -1 : 1;
      const n = i % 3;
      const e = Math.max(0.001, k[n]);
      if (n === 0) o.position.set(l * 0.25 * e, 1.98, 0.55);
      if (n === 1) o.position.set(l * 0.5, 1.98 - 0.34 * e, 0.55);
      if (n === 2) o.position.set(l * (0.5 - 0.25 * e), 1.3, 0.55);
      if (n === 1) o.scale.set(1, 0.68 * e, 1);
      else o.scale.set(0.5 * e, 1, 1);
    });
  });

  return (
    <group ref={raiz}>
      {/* piernas */}
      {[-1, 1].map((l) => (
        <group key={l}>
          <group ref={p(`p${l}`)}>
            <mesh geometry={geo.muslo} castShadow>
              <Mat c={PIEL} />
            </mesh>
            <mesh geometry={geo.pantalon} position-y={-0.09} rotation-x={Math.PI} castShadow>
              <Mat c={NEGRO} />
            </mesh>
          </group>
          <group ref={p(`g${l}`)}>
            <mesh geometry={geo.media} position-y={0.02} castShadow>
              <Mat c={NEGRO} />
            </mesh>
            {[-0.085, -0.12].map((y) => (
              <mesh key={y} position-y={y} rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.077, 0.011, 8, 20]} />
                <Mat c={CAMISETA} />
              </mesh>
            ))}
          </group>
          <group ref={p(`f${l}`)}>
            <mesh position={[0, -0.015, 0.06]} scale={[0.88, 0.66, 1.65]} castShadow>
              <sphereGeometry args={[0.105, 18, 12]} />
              <Mat c="#26233a" r={0.35} />
            </mesh>
            <mesh position={[0, -0.075, 0.055]}>
              <boxGeometry args={[0.15, 0.025, 0.3]} />
              <Mat c="#efe6d6" />
            </mesh>
          </group>
        </group>
      ))}

      <mesh geometry={geo.cadera} scale={[1, 1, 0.84]} castShadow>
        <Mat c={NEGRO} />
      </mesh>

      <group ref={torso}>
        <mesh geometry={geo.camiseta} scale={[1, 1, 0.86]} castShadow receiveShadow>
          <Mat c={CAMISETA} r={0.7} />
        </mesh>
        {/* cuello, tapeta, bolsillos y escudo con corazón */}
        <mesh position-y={1.5} rotation-x={Math.PI / 2 - 0.12}>
          <torusGeometry args={[0.118, 0.034, 10, 26]} />
          <Mat c={NEGRO} />
        </mesh>
        {[-1, 1].map((l) => (
          <RoundedBox key={l} args={[0.125, 0.12, 0.02]} radius={0.012} position={[l * 0.125, 1.27, 0.212]} rotation={[-0.08, l * 0.42, 0]}>
            <Mat c={l < 0 ? '#d7a52b' : NEGRO} />
          </RoundedBox>
        ))}
        <mesh position={[0.128, 1.27, 0.228]} rotation={[-0.08, 0.42, Math.PI / 4]}>
          <planeGeometry args={[0.04, 0.04]} />
          <meshStandardMaterial color="#ff5d73" emissive="#ff5d73" emissiveIntensity={0.4} />
        </mesh>
        {/* cordón del silbato */}
        <mesh position={[0, 1.36, 0.15]} rotation-x={-0.42} scale={[0.62, 1, 1]}>
          <torusGeometry args={[0.17, 0.007, 6, 30]} />
          <Mat c="#c23a50" />
        </mesh>
        <group ref={pito}>
          <Silbato />
        </group>

        {[-1, 1].map((l) => (
          <group key={l}>
            <group ref={p(`b${l}`)}>
              <mesh geometry={geo.brazo} castShadow>
                <Mat c={PIEL} />
              </mesh>
              <mesh geometry={geo.manga} position-y={-0.1} rotation-x={Math.PI} castShadow>
                <Mat c={CAMISETA} r={0.7} />
              </mesh>
              <mesh position-y={-0.26}>
                <sphereGeometry args={[0.102, 18, 14]} />
                <Mat c={CAMISETA} r={0.7} />
              </mesh>
              <mesh position-y={0.035} rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.08, 0.014, 8, 22]} />
                <Mat c={NEGRO} />
              </mesh>
            </group>
            <group ref={p(`a${l}`)}>
              <mesh geometry={geo.brazo} scale={[0.92, 1, 0.92]} castShadow>
                <Mat c={PIEL} />
              </mesh>
              <mesh position-y={0.15} rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.058, 0.019, 8, 20]} />
                <Mat c={l < 0 ? '#c23a50' : NEGRO} />
              </mesh>
            </group>
            <group ref={p(`m${l}`)}>
              <mesh castShadow scale={[1, 1.08, 0.9]}>
                <sphereGeometry args={[0.083, 18, 14]} />
                <Mat c={PIEL} />
              </mesh>
              {/* dedos: tres nudillos y el pulgar */}
              {[-0.04, 0, 0.04].map((x) => (
                <mesh key={x} position={[x, 0.05, 0.04]}>
                  <sphereGeometry args={[0.031, 10, 8]} />
                  <Mat c={PIEL} />
                </mesh>
              ))}
              <mesh position={[-l * 0.07, 0.03, 0.025]}>
                <sphereGeometry args={[0.032, 10, 8]} />
                <Mat c={PIEL} />
              </mesh>
            </group>
          </group>
        ))}

        <mesh position-y={1.57}>
          <cylinderGeometry args={[0.085, 0.1, 0.14, 18]} />
          <Mat c="#e2ae8b" />
        </mesh>

        <group position-y={1.6}>
          <group ref={cabeza}>
            <group position-y={0.22}>
              <mesh scale={[0.98, 1.06, 0.98]} castShadow>
                <sphereGeometry args={[0.24, 36, 28]} />
                <Mat c={PIEL} r={0.5} />
              </mesh>
              {/* corona de pelo: abierta por delante */}
              <mesh position={[0, -0.005, -0.045]} scale={[1.02, 1, 0.94]} geometry={geo.calva} castShadow>
                <meshStandardMaterial color="#3a2a24" roughness={0.9} side={THREE.DoubleSide} />
              </mesh>
              {[-1, 1].map((l) => (
                <mesh key={l} position={[l * 0.238, -0.025, 0.015]} scale={[0.55, 1, 0.82]}>
                  <sphereGeometry args={[0.062, 14, 12]} />
                  <Mat c="#e8b08f" />
                </mesh>
              ))}
              {/* pinganillo con su micrófono */}
              <mesh position={[-0.262, -0.02, 0.03]}>
                <sphereGeometry args={[0.03, 12, 10]} />
                <Mat c={NEGRO} r={0.4} />
              </mesh>
              <mesh ref={luz} position={[-0.285, -0.012, 0.045]}>
                <sphereGeometry args={[0.012, 10, 8]} />
                <meshBasicMaterial color="#400" toneMapped={false} />
              </mesh>
              <mesh position={[-0.225, -0.085, 0.13]} rotation={[1.1, -0.35, 0]}>
                <capsuleGeometry args={[0.007, 0.17, 4, 8]} />
                <Mat c={NEGRO} r={0.4} />
              </mesh>

              <group ref={ojos} position={[0, 0.03, 0]}>
                {[-1, 1].map((l) => (
                  <group key={l} position={[l * 0.082, 0, 0.213]} rotation-y={l * 0.32}>
                    <mesh scale={[1, 1.22, 0.42]}>
                      <sphereGeometry args={[0.042, 18, 16]} />
                      <Mat c="#fffdf8" r={0.3} />
                    </mesh>
                    <mesh position={[-l * 0.004, -0.002, 0.0145]} scale={[0.9, 1.12, 0.3]}>
                      <sphereGeometry args={[0.027, 16, 14]} />
                      <meshStandardMaterial color="#1d120f" roughness={0.12} />
                    </mesh>
                    <mesh position={[0.008, 0.013, 0.0235]}>
                      <sphereGeometry args={[0.0075, 8, 8]} />
                      <meshBasicMaterial color="#fff" />
                    </mesh>
                  </group>
                ))}
              </group>
              <group ref={cejas}>
                {[-1, 1].map((l) => (
                  <mesh key={l} geometry={geo.ceja} position={[l * 0.088, 0.105, 0.212]} rotation={[-0.2, l * 0.36, l * -0.12]}>
                    <Mat c="#3a2a24" />
                  </mesh>
                ))}
              </group>
              <mesh position={[0, -0.028, 0.248]} scale={[1.05, 0.9, 1]}>
                <sphereGeometry args={[0.046, 18, 16]} />
                <Mat c="#eba582" r={0.55} />
              </mesh>
              <group ref={bigote}>
                {[-1, 1].map((l) => (
                  <mesh key={l} geometry={geo.bigote} position={[0, -0.079, 0.232]} scale={[l, 1.15, 1]}>
                    <meshStandardMaterial color="#3a2a24" roughness={0.9} side={THREE.DoubleSide} />
                  </mesh>
                ))}
              </group>
              <mesh ref={sonrisa} geometry={geo.sonrisa} position={[0, -0.122, 0.212]}>
                <Mat c="#9c3f46" />
              </mesh>
              <mesh ref={oh} position={[0, -0.135, 0.205]} scale={0.01}>
                <sphereGeometry args={[0.034, 16, 14]} />
                <Mat c="#6b2530" />
              </mesh>
              <group ref={mofletes} position={[0, -0.08, 0.15]}>
                {[-1, 1].map((l) => (
                  <mesh key={l} position={[l * 0.135, 0, 0.02]}>
                    <sphereGeometry args={[0.078, 18, 14]} />
                    <Mat c="#ef9f86" r={0.6} />
                  </mesh>
                ))}
              </group>
            </group>
          </group>
        </group>

        <group ref={cartel}>
          <Cartel reloj={reloj} />
        </group>
        <group ref={recuadro} visible={false}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i}>
              <boxGeometry args={i % 3 === 1 ? [0.022, 1, 0.022] : [1, 0.022, 0.022]} />
              <meshBasicMaterial color={[1.2, 3.4, 2]} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
