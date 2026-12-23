import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { articular, hueso } from '../../lib/huesos';
import { rng } from '../../lib/seed';
import { fiu, golpe, ronquido, tecla } from '../../lib/sonido';
import { geoPino, torno } from '../camino/formas';

/** El salón la mañana del 25 (guion: docs/prorroga.md). `reloj.huida` arranca cuando se despierta. */

export type Pista = 'galletas' | 'lista' | 'bota' | 'papel';
export type Toque = Pista | 'saco' | 'noel';
export type Reloj = { huida: number; mueve: Partial<Record<Toque, number>> };
type R = MutableRefObject<Reloj>;

/** Momentos de la huida, en segundos. */
const H = { salta: 0.12, corre: 1.7, llega: 3.0, sube: 3.35, fuera: 3.95, carta: 4.3, posa: 6.1, trineo: 5.0 };

const Mat = ({ c, r = 0.85 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const tramo = (t: number, a: number, b: number) => {
  const x = c01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const tubo = (p: [number, number, number][], g: number, n = 18) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => v(...q))), n, g, 8);

function lienzo(w: number, h: number, pintar: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pintar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ───────── Papá Noel ───────── */

const BRAZO = 0.31;
const PIERNA = 0.37;
const SILLON = v(0, 0, -0.35);
const CHIMENEA = v(1.22, 0, -1.42);

export function Noel({ reloj, onTocar }: { reloj: R; onTocar: (t: Toque) => void }) {
  const raiz = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const panza = useRef<THREE.Group>(null);
  const cabeza = useRef<THREE.Group>(null);
  const gorro = useRef<THREE.Group>(null);
  const cerrados = useRef<THREE.Group>(null);
  const abiertos = useRef<THREE.Group>(null);
  const cejas = useRef<THREE.Group>(null);
  const bigote = useRef<THREE.Group>(null);
  const boca = useRef<THREE.Mesh>(null);
  const pompa = useRef<THREE.Mesh>(null);
  const saco = useRef<THREE.Group>(null);
  const partes = useRef<Record<string, THREE.Object3D | null>>({});
  const p = (k: string) => (o: THREE.Object3D | null) => void (partes.current[k] = o);
  const ciclo = useRef(-1);

  const geo = useMemo(() => {
    const barba: [number, number, number, number][] = [];
    const r = rng(25);
    // la barba: mechones redondos en filas que se estrechan hacia abajo
    for (let f = 0; f < 6; f++) {
      const n = 6 - Math.floor(f * 0.85);
      for (let i = 0; i < n; i++) {
        const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * (1.9 - f * 0.24);
        barba.push([Math.sin(a) * (0.235 - f * 0.012), -0.135 - f * 0.072, Math.cos(a) * 0.215 + 0.015 + f * 0.012, 0.08 + r() * 0.018 - f * 0.004]);
      }
    }
    const cono = new THREE.ConeGeometry(0.225, 0.62, 28, 12, true).translate(0, 0.31, 0);
    const q = cono.attributes.position;
    for (let i = 0; i < q.count; i++) {
      // se dobla hacia un lado y cae
      const y = Math.max(0, q.getY(i) / 0.62);
      q.setX(i, q.getX(i) + y ** 2.2 * 0.34);
      q.setY(i, q.getY(i) - y ** 3 * 0.2);
    }
    cono.computeVertexNormals();
    return {
      barba,
      cono,
      cuerpo: torno([[0.02, -0.13], [0.34, -0.12], [0.44, 0.06], [0.475, 0.26], [0.42, 0.5], [0.31, 0.68], [0.15, 0.79], [0.02, 0.82]], 44).rotateY(Math.PI),
      brazo: new THREE.CapsuleGeometry(0.098, BRAZO, 5, 14),
      pierna: new THREE.CapsuleGeometry(0.12, PIERNA, 5, 14),
      tira: tubo([[0, -0.1, 0.36], [0, 0.06, 0.445], [0, 0.26, 0.478], [0, 0.48, 0.43], [0, 0.68, 0.31]], 0.048, 24),
      ojo: tubo([[-0.042, 0.008, 0], [0, -0.014, 0.008], [0.042, 0.008, 0]], 0.0085),
      ceja: tubo([[-0.055, -0.008, -0.008], [0, 0.016, 0.006], [0.055, -0.006, -0.012]], 0.024),
      bigote: tubo([[0, 0.008, 0.02], [0.06, 0.012, 0.015], [0.125, -0.02, -0.015], [0.175, 0.012, -0.06]], 0.04, 20),
    };
  }, []);
  const tmp = useMemo(() => ({ a: v(0, 0, 0), b: v(0, 0, 0), h: v(0, 0, 0), c: v(0, 0, 0) }), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const huye = reloj.current.huida;
    const s = huye ? (performance.now() - huye) / 1000 : 0;
    const despierto = huye ? tramo(s, 0, 0.1) : 0;
    const enPie = tramo(s, H.salta, 0.55);
    const q = partes.current;

    // respiración: coge aire 1,3 s y lo suelta despacio
    const T = 3.4;
    const f = (t % T) / T;
    const aire = f < 0.4 ? Math.sin((f / 0.4) * (Math.PI / 2)) : Math.cos(((f - 0.4) / 0.6) * (Math.PI / 2));
    const n = Math.floor(t / T);
    if (!huye && n !== ciclo.current) {
      ciclo.current = n;
      if (n > 0) ronquido();
    }
    const dormido = 1 - despierto;
    // si lo tocan, se remueve
    const m = reloj.current.mueve.noel ? (performance.now() - reloj.current.mueve.noel) / 1000 : 9;
    const remueve = m < 1.2 ? Math.sin((m / 1.2) * Math.PI) * dormido : 0;

    // camino a la chimenea, a saltos
    const k = c01((s - H.corre) / (H.llega - H.corre));
    const bota = k > 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 4)) : 0;
    const brinco = s > H.salta && s < 1.0 ? Math.sin(c01((s - H.salta) / 0.62) * Math.PI) * 0.55 : 0;
    const g = raiz.current!;
    g.position.lerpVectors(SILLON, tmp.a.set(0.15, 0, 0.72), tramo(s, H.salta, 0.75));
    if (k > 0) {
      // rodea el sillón por delante
      g.position.set(THREE.MathUtils.lerp(0.15, CHIMENEA.x, c01(k * 1.35)), 0, THREE.MathUtils.lerp(0.72, CHIMENEA.z, c01((k - 0.25) / 0.75)));
    }
    g.position.y = brinco + bota * 0.24;
    g.rotation.y = k > 0 ? tramo(k, 0, 0.2) * (0.9 + 1.6 * tramo(k, 0.3, 0.6)) * (1 - tramo(k, 0.85, 1)) : 0;
    // se encoge para entrar y sale disparado
    const encoge = tramo(s, H.llega - 0.25, H.llega);
    const sube = c01((s - H.sube) / (H.fuera - H.sube));
    g.scale.set(1 - encoge * 0.24 - sube * 0.25, 1 - encoge * 0.5 + sube * 0.75 - (1 - bota) * 0.07 * (k > 0 && k < 1 ? 1 : 0), 1 - encoge * 0.35);
    g.position.y += sube * sube * 4.2;
    g.visible = s < H.fuera + 0.1;

    const pelvis = tmp.b.set(0, THREE.MathUtils.lerp(0.66, 0.74, enPie), THREE.MathUtils.lerp(-0.04, 0, enPie));
    const tr = torso.current!;
    tr.position.copy(pelvis);
    tr.rotation.set(THREE.MathUtils.lerp(-0.3 - aire * 0.02, 0.05, enPie), 0, remueve * Math.sin(m * 14) * 0.05 + 0.04 * dormido);
    panza.current!.scale.set(1 + aire * 0.035 * dormido, 1 + aire * 0.02 * dormido, 1 + aire * 0.095 * dormido);

    // brazos: uno cuelga, el otro en la barriga; al despertar, manos a la cabeza y luego a correr
    const susto = tramo(s, 0.15, 0.4) * (1 - tramo(s, H.corre - 0.3, H.corre));
    const mano = {
      [-1]: v(-0.74, 0.12, 0.2).add(v(0, Math.sin(t * 1.85) * 0.02, 0)).lerp(v(-0.36, 1.02, 0.2), susto).lerp(v(-0.52, 0.42, Math.sin(k * 25) * 0.34), tramo(s, H.corre - 0.3, H.corre)),
      [1]: v(0.1 + remueve * 0.12, 0.3, 0.5 + aire * 0.05 * dormido).lerp(v(0.36, 1.02, 0.2), susto).lerp(v(0.3, 0.86, -0.2), tramo(s, H.corre - 0.3, H.corre)),
    };
    for (const l of [-1, 1] as const) {
      const hombro = tmp.h.set(l * 0.34, 0.58, 0);
      const c = tmp.c.copy(articular(hombro, mano[l], BRAZO, tmp.a.set(l, -0.5, mano[l].y > 0.8 ? 0.2 : -0.5)));
      hueso(q[`b${l}`]!, hombro, c, BRAZO);
      hueso(q[`a${l}`]!, c, mano[l], BRAZO);
      q[`m${l}`]!.position.copy(mano[l]);
      q[`p${l}`]!.position.copy(mano[l]).lerp(c, 0.26);
      q[`p${l}`]!.quaternion.copy(q[`a${l}`]!.quaternion);
    }
    // piernas: estiradas sobre la caja; luego, corriendo
    for (const l of [-1, 1] as const) {
      const paso = k > 0 && k < 1 ? Math.sin(k * 25 + (l > 0 ? Math.PI : 0)) : 0;
      const pie = v(l * 0.2, 0.53, 0.7).lerp(v(l * 0.2, 0.1 + Math.max(0, paso) * 0.22, paso * 0.3), enPie);
      const cadera = tmp.h.set(l * 0.17, pelvis.y - 0.04, pelvis.z + 0.06);
      const c = tmp.c.copy(articular(cadera, pie, PIERNA, tmp.a.set(l * 0.35, 1, 0.5)));
      hueso(q[`u${l}`]!, cadera, c, PIERNA);
      hueso(q[`g${l}`]!, c, pie, PIERNA);
      const o = q[`f${l}`]!;
      o.position.copy(pie);
      // el pie del calcetín se menea solo mientras sueña
      o.rotation.set(THREE.MathUtils.lerp(-1.25, 0, enPie), 0, dormido * (l * -0.22 + (l > 0 ? Math.max(0, Math.sin(t * 0.9)) * Math.sin(t * 9) * 0.16 : 0)));
    }

    const cb = cabeza.current!;
    cb.rotation.set(THREE.MathUtils.lerp(-0.1 - aire * 0.07, -0.05, enPie), susto * Math.sin(s * 9) * 0.5, THREE.MathUtils.lerp(0.26, 0, enPie) - remueve * 0.2);
    const go = gorro.current!;
    // dormido, el gorro le tapa la frente; al despertar salta y vuelve a caer
    go.position.y = THREE.MathUtils.lerp(0.145, 0.15, despierto) + (s > 0.05 && s < 0.9 ? Math.sin(c01((s - 0.05) / 0.85) * Math.PI) * 0.5 : 0);
    go.rotation.set(THREE.MathUtils.lerp(-0.02, -0.08, despierto), 0, THREE.MathUtils.lerp(-0.1, 0, despierto) + aire * 0.03 * dormido);
    cerrados.current!.visible = despierto < 0.5;
    abiertos.current!.visible = despierto >= 0.5;
    abiertos.current!.scale.setScalar(1 + susto * 0.3);
    cejas.current!.position.y = susto * 0.055 + aire * 0.008 * dormido;
    // al soltar el aire tiembla el bigote
    const sopla = f > 0.4 ? (1 - (f - 0.4) / 0.6) * dormido : 0;
    bigote.current!.rotation.x = -sopla * (0.16 + Math.sin(t * 55) * 0.07);
    boca.current!.scale.set(1, Math.max(0.15, dormido * (0.25 + sopla * 0.75) + susto * 1.5), 1);
    const po = pompa.current!;
    po.visible = dormido > 0.5;
    po.scale.setScalar(0.03 + aire * 0.12);

    // el saco: al lado del sillón, y en la huida al hombro
    const lleva = tramo(s, 0.9, 1.5);
    const sa = saco.current!;
    const late = reloj.current.mueve.saco ? Math.sin(t * 7) * 0.02 + 0.02 : 0;
    const ms = reloj.current.mueve.lista !== undefined ? 0 : 0;
    sa.position.set(1.02, ms, 0.52).lerp(tmp.a.copy(g.position).add(v(0.14, 1.05 * g.scale.y, -0.45)), lleva);
    sa.scale.setScalar((1 + late) * (1 - lleva * 0.25));
    sa.scale.y *= g.scale.y < 1 && lleva > 0.9 ? g.scale.y : 1;
    sa.rotation.z = -lleva * 0.5;
    sa.visible = s < H.fuera;
  });

  const piel = '#f3bf9f';
  const rojo = '#c8283c';
  const blanco = '#fff8f0';
  const tocar = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onTocar('noel');
  };
  return (
    <>
      <group ref={raiz} onClick={tocar}>
        {[-1, 1].map((l) => (
          <group key={l}>
            {['u', 'g'].map((x) => (
              <mesh key={x} ref={p(`${x}${l}`)} geometry={geo.pierna} castShadow>
                <Mat c={rojo} />
              </mesh>
            ))}
            <group ref={p(`f${l}`)}>
              {l < 0 ? (
                <>
                  <mesh position={[0, 0.1, -0.01]} castShadow>
                    <cylinderGeometry args={[0.15, 0.125, 0.24, 20]} />
                    <Mat c="#2b2230" r={0.45} />
                  </mesh>
                  <mesh position-y={0.21} rotation-x={Math.PI / 2}>
                    <torusGeometry args={[0.145, 0.045, 10, 24]} />
                    <Mat c={blanco} />
                  </mesh>
                  <mesh position={[0, -0.01, 0.08]} scale={[0.95, 0.7, 1.55]} castShadow>
                    <sphereGeometry args={[0.135, 20, 14]} />
                    <Mat c="#2b2230" r={0.45} />
                  </mesh>
                </>
              ) : (
                <>
                  {/* el calcetín: a rayas, y con un tomate */}
                  {[0, 1, 2, 3, 4].map((i) => (
                    <mesh key={i} position={[0, 0.16 - i * 0.045, 0.006 * i]} rotation-x={Math.PI / 2}>
                      <torusGeometry args={[0.085, 0.034, 10, 22]} />
                      <Mat c={i % 2 ? blanco : '#3f8f68'} />
                    </mesh>
                  ))}
                  <mesh position={[0, -0.015, 0.075]} scale={[0.8, 0.72, 1.5]} castShadow>
                    <sphereGeometry args={[0.115, 20, 14]} />
                    <Mat c="#3f8f68" />
                  </mesh>
                  <mesh position={[0.012, 0.01, 0.235]}>
                    <sphereGeometry args={[0.042, 14, 12]} />
                    <Mat c={piel} r={0.6} />
                  </mesh>
                </>
              )}
            </group>
          </group>
        ))}

        <group ref={torso}>
          <group ref={panza}>
            <mesh geometry={geo.cuerpo} scale={[1, 1, 0.94]} castShadow receiveShadow>
              <Mat c={rojo} />
            </mesh>
            <mesh geometry={geo.tira} scale={[1, 1, 0.95]}>
              <Mat c={blanco} />
            </mesh>
            <mesh position-y={-0.1} rotation-x={Math.PI / 2} scale={[1, 0.94, 1]}>
              <torusGeometry args={[0.37, 0.06, 12, 40]} />
              <Mat c={blanco} />
            </mesh>
            <mesh position-y={0.12} rotation-x={Math.PI / 2} scale={[1, 0.95, 1.5]}>
              <torusGeometry args={[0.448, 0.034, 10, 44]} />
              <Mat c="#2b2230" r={0.4} />
            </mesh>
            <mesh position={[0, 0.12, 0.462]}>
              <torusGeometry args={[0.062, 0.017, 8, 4]} />
              <meshStandardMaterial color="#f0c758" roughness={0.25} metalness={0.6} />
            </mesh>
          </group>
          {[-1, 1].map((l) => (
            <group key={l}>
              {['b', 'a'].map((x) => (
                <mesh key={x} ref={p(`${x}${l}`)} geometry={geo.brazo} castShadow>
                  <Mat c={rojo} />
                </mesh>
              ))}
              <group ref={p(`p${l}`)}>
                <mesh rotation-x={Math.PI / 2}>
                  <torusGeometry args={[0.09, 0.042, 10, 22]} />
                  <Mat c={blanco} />
                </mesh>
              </group>
              <group ref={p(`m${l}`)}>
                <mesh castShadow>
                  <sphereGeometry args={[0.1, 18, 14]} />
                  <Mat c="#3b7a5c" />
                </mesh>
                <mesh position={[-l * 0.075, 0.035, 0.03]}>
                  <sphereGeometry args={[0.045, 12, 10]} />
                  <Mat c="#3b7a5c" />
                </mesh>
              </group>
            </group>
          ))}

          <group ref={cabeza} position={[0, 0.96, 0.04]}>
            <mesh castShadow>
              <sphereGeometry args={[0.245, 32, 26]} />
              <Mat c={piel} r={0.6} />
            </mesh>
            {[-1, 1].map((l) => (
              <mesh key={l} position={[l * 0.238, 0, 0]} scale={[0.55, 1, 0.8]}>
                <sphereGeometry args={[0.058, 14, 12]} />
                <Mat c="#ecaf8e" />
              </mesh>
            ))}
            {geo.barba.map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} castShadow={i % 3 === 0}>
                <sphereGeometry args={[r, 14, 12]} />
                <Mat c={i % 2 ? blanco : '#f3e9e2'} r={0.95} />
              </mesh>
            ))}
            {/* patillas y pelo de la nuca */}
            {[-1, 1].map((l) => (
              <group key={l}>
                <mesh position={[l * 0.215, -0.05, 0.06]}>
                  <sphereGeometry args={[0.07, 12, 10]} />
                  <Mat c={blanco} r={0.95} />
                </mesh>
                <mesh position={[l * 0.13, -0.05, -0.18]}>
                  <sphereGeometry args={[0.11, 12, 10]} />
                  <Mat c={blanco} r={0.95} />
                </mesh>
                <mesh position={[l * 0.13, -0.005, 0.2]} scale={[1, 0.8, 0.45]}>
                  <sphereGeometry args={[0.055, 14, 10]} />
                  <Mat c="#ee8a7c" />
                </mesh>
              </group>
            ))}
            <group ref={cerrados}>
              {[-1, 1].map((l) => (
                <mesh key={l} geometry={geo.ojo} position={[l * 0.09, 0.052, 0.232]} rotation-y={l * 0.36}>
                  <Mat c="#5a3428" />
                </mesh>
              ))}
            </group>
            <group ref={abiertos} visible={false}>
              {[-1, 1].map((l) => (
                <group key={l} position={[l * 0.088, 0.066, 0.212]} rotation-y={l * 0.32}>
                  <mesh scale={[1, 1.2, 0.45]}>
                    <sphereGeometry args={[0.044, 16, 14]} />
                    <Mat c="#fffdf8" r={0.3} />
                  </mesh>
                  <mesh position-z={0.017} scale={[1, 1.1, 0.35]}>
                    <sphereGeometry args={[0.024, 14, 12]} />
                    <Mat c="#2c5a8e" r={0.15} />
                  </mesh>
                </group>
              ))}
            </group>
            <group ref={cejas}>
              {[-1, 1].map((l) => (
                <mesh key={l} geometry={geo.ceja} position={[l * 0.092, 0.125, 0.212]} rotation={[0, l * 0.36, l * -0.1]}>
                  <Mat c={blanco} r={0.95} />
                </mesh>
              ))}
            </group>
            <mesh ref={boca} position={[0, -0.112, 0.262]}>
              <sphereGeometry args={[0.044, 16, 12]} />
              <Mat c="#7c2a35" />
            </mesh>
            <group ref={bigote} position={[0, -0.052, 0.262]}>
              {[-1, 1].map((l) => (
                <mesh key={l} geometry={geo.bigote} scale={[l, 1, 1]}>
                  <meshStandardMaterial color={blanco} roughness={0.95} side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, 0.012, 0.268]} scale={[1.1, 0.95, 1]}>
              <sphereGeometry args={[0.058, 18, 14]} />
              <Mat c="#ea8272" r={0.5} />
            </mesh>
            <mesh ref={pompa} position={[0.1, 0.01, 0.36]}>
              <sphereGeometry args={[1, 22, 18]} />
              <meshPhysicalMaterial color="#d6ecff" transparent opacity={0.42} roughness={0.05} clearcoat={1} depthWrite={false} />
            </mesh>
            <group ref={gorro}>
              <mesh geometry={geo.cono} castShadow>
                <meshStandardMaterial color={rojo} roughness={0.85} side={THREE.DoubleSide} />
              </mesh>
              <mesh rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.222, 0.058, 12, 34]} />
                <Mat c={blanco} r={0.95} />
              </mesh>
              <mesh position={[0.37, 0.4, 0]} castShadow>
                <sphereGeometry args={[0.085, 18, 14]} />
                <Mat c={blanco} r={0.95} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* el saco va aparte: ella lo toca a él y al saco por separado */}
      <group
        ref={saco}
        onClick={(e) => {
          e.stopPropagation();
          onTocar('saco');
        }}
      >
        <Saco />
      </group>
    </>
  );
}

function Saco() {
  const g = useMemo(() => {
    const s = torno([[0.02, 0], [0.25, 0.01], [0.36, 0.12], [0.37, 0.32], [0.28, 0.52], [0.12, 0.64], [0.1, 0.68], [0.19, 0.78], [0.2, 0.8]], 40);
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // pliegues de tela
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const y = p.getY(i);
      const f = 1 + Math.sin(a * 9) * 0.045 * Math.min(1, y * 2) + Math.sin(a * 4 + 1) * 0.03;
      p.setX(i, p.getX(i) * f);
      p.setZ(i, p.getZ(i) * f);
    }
    s.computeVertexNormals();
    return s;
  }, []);
  return (
    <group>
      <mesh geometry={g} castShadow receiveShadow>
        <meshStandardMaterial color="#a8683c" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.66} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.115, 0.024, 8, 26]} />
        <Mat c="#f0d79a" />
      </mesh>
      <mesh position={[0.02, 0.28, 0.36]} rotation={[-0.12, 0, 0.12]}>
        <planeGeometry args={[0.24, 0.24]} />
        <Mat c="#c98f5a" />
      </mesh>
    </group>
  );
}

/* ───────── El salón ───────── */

function Habitacion({ reloj }: { reloj: R }) {
  const texs = useMemo(() => {
    const r = rng(7);
    return {
      suelo: lienzo(512, 512, (g) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = ['#7c4a33', '#865139', '#734431', '#8b573d'][i % 4];
          g.fillRect(i * 64, 0, 63, 512);
          for (let k = 0; k < 26; k++) {
            g.fillStyle = 'rgba(50,20,14,0.13)';
            g.fillRect(i * 64 + r() * 60, r() * 512, 1.5, 30 + r() * 90);
          }
          g.fillStyle = '#4d2a20';
          g.fillRect(i * 64, (i * 197) % 512, 63, 3);
        }
      }),
      pared: lienzo(512, 512, (g) => {
        g.fillStyle = '#5a2740';
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 8; i++) {
          g.fillStyle = 'rgba(255,190,190,0.05)';
          g.fillRect(i * 64, 0, 32, 512);
        }
        g.fillStyle = 'rgba(231,196,119,0.3)';
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) {
            g.beginPath();
            g.arc(x * 64 + 16, y * 64 + (x % 2) * 32 + 16, 2.6, 0, 7);
            g.fill();
          }
      }),
      cielo: lienzo(256, 256, (g) => {
        const d = g.createLinearGradient(0, 0, 0, 256);
        d.addColorStop(0, '#5d7fc4');
        d.addColorStop(0.55, '#f0a9b4');
        d.addColorStop(1, '#ffdca8');
        g.fillStyle = d;
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#eef3ff';
        g.beginPath();
        g.moveTo(0, 256);
        g.lineTo(0, 205);
        g.quadraticCurveTo(70, 172, 140, 206);
        g.quadraticCurveTo(200, 232, 256, 196);
        g.lineTo(256, 256);
        g.fill();
      }),
    };
  }, []);
  useEffect(() => () => Object.values(texs).forEach((t) => t.dispose()), [texs]);
  const reno = useRef<THREE.Group>(null);
  const nariz = useRef<THREE.MeshBasicMaterial>(null);
  const trineo = useRef<THREE.Group>(null);
  const fuego = useRef<THREE.PointLight>(null);
  const brasas = useRef<(THREE.Mesh | null)[]>([]);
  const nieve = useRef<THREE.Points>(null);
  const copos = useMemo(() => {
    const r = rng(12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 34 * 3 }, () => r()), 3));
    return { g, base: Array.from({ length: 34 }, () => [r() - 0.5, r(), 0.15 + r() * 0.2]) };
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const s = reloj.current.huida ? (performance.now() - reloj.current.huida) / 1000 : 0;
    // el reno se asoma, mira y pierde la paciencia
    const asoma = Math.max(0, Math.sin(t * 0.55)) ** 0.4;
    reno.current!.position.set(-0.24, -0.8 + (s ? 0.62 * (1 - tramo(s, 0.6, 1.2)) : asoma * 0.62), 0.03);
    reno.current!.rotation.y = Math.sin(t * 0.8) * 0.4;
    reno.current!.rotation.z = Math.sin(t * 1.7) * 0.05;
    const b = 1 + Math.max(0, Math.sin(t * 4)) * 2.2;
    nariz.current!.color.setRGB(b, 0.18, 0.2);
    trineo.current!.position.set(-1.1 + tramo(s, H.trineo, H.trineo + 1.7) * 2.3, -0.12 + tramo(s, H.trineo, H.trineo + 1.7) * 0.5, -0.02);
    const parpadeo = 0.8 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.08;
    const soplo = s > H.sube && s < H.fuera + 0.5 ? 0.15 : 1;
    fuego.current!.intensity = 7 * parpadeo * soplo;
    brasas.current.forEach((m, i) => m && m.scale.set(1, (0.75 + Math.sin(t * (7 + i) + i * 2) * 0.28) * soplo, 1));
    const p = copos.g.attributes.position as THREE.BufferAttribute;
    copos.base.forEach(([x, y, w], i) => p.setXYZ(i, x * 1.2 + Math.sin(t + i) * 0.03, ((((y - t * w * 0.5) % 1) + 1) % 1) - 0.5, 0.01));
    p.needsUpdate = true;
  });

  const ladrillo = '#9c4a3e';
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[9, 7]} />
        <meshStandardMaterial map={texs.suelo} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.012, 0.75]} rotation-x={-Math.PI / 2} scale={[1.55, 1.15, 1]} receiveShadow>
        <circleGeometry args={[1, 48]} />
        <Mat c="#2f5a55" />
      </mesh>
      <mesh position={[0, 0.014, 0.75]} rotation-x={-Math.PI / 2} scale={[1.55, 1.15, 1]} receiveShadow>
        <ringGeometry args={[0.8, 0.88, 48]} />
        <Mat c="#e7c477" />
      </mesh>
      <mesh position={[0, 2.5, -1.75]} receiveShadow>
        <planeGeometry args={[9, 5]} />
        <meshStandardMaterial map={texs.pared} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.12, -1.72]}>
        <boxGeometry args={[9, 0.24, 0.06]} />
        <Mat c="#f0dcc6" />
      </mesh>

      {/* ventana con el reno */}
      <group position={[-0.08, 2.42, -1.72]}>
        <mesh>
          <planeGeometry args={[1.16, 1.1]} />
          <meshBasicMaterial map={texs.cielo} />
        </mesh>
        <points ref={nieve} geometry={copos.g}>
          <pointsMaterial color="#fff" size={0.035} />
        </points>
        <group ref={trineo} scale={0.15}>
          <mesh>
            <boxGeometry args={[0.9, 0.4, 0.02]} />
            <meshBasicMaterial color="#4a2340" />
          </mesh>
          <mesh position={[-0.25, 0.4, 0]}>
            <circleGeometry args={[0.3, 18]} />
            <meshBasicMaterial color="#4a2340" />
          </mesh>
          {[1.1, 1.75].map((x) => (
            <group key={x} position={[x, 0.18, 0]}>
              <mesh>
                <planeGeometry args={[0.44, 0.2]} />
                <meshBasicMaterial color="#4a2340" />
              </mesh>
              <mesh position={[0.26, 0.2, 0]}>
                <circleGeometry args={[0.12, 12]} />
                <meshBasicMaterial color="#4a2340" />
              </mesh>
              <mesh position={[-0.1, -0.2, 0]} rotation-z={0.5}>
                <planeGeometry args={[0.06, 0.32]} />
                <meshBasicMaterial color="#4a2340" />
              </mesh>
              <mesh position={[0.14, -0.2, 0]} rotation-z={-0.5}>
                <planeGeometry args={[0.06, 0.32]} />
                <meshBasicMaterial color="#4a2340" />
              </mesh>
            </group>
          ))}
        </group>
        <group ref={reno} position-z={0.03} scale={[1, 1, 0.3]}>
          <mesh position-y={0.18} scale={[0.85, 1, 0.8]}>
            <sphereGeometry args={[0.22, 22, 18]} />
            <Mat c="#9a6238" />
          </mesh>
          <mesh position={[0, 0.07, 0.14]} scale={[0.95, 0.78, 1]}>
            <sphereGeometry args={[0.15, 20, 16]} />
            <Mat c="#c99264" />
          </mesh>
          <mesh position={[0, 0.11, 0.3]}>
            <sphereGeometry args={[0.062, 16, 14]} />
            <meshBasicMaterial ref={nariz} toneMapped={false} />
          </mesh>
          {[-1, 1].map((l) => (
            <group key={l}>
              <mesh position={[l * 0.085, 0.24, 0.19]}>
                <sphereGeometry args={[0.03, 12, 10]} />
                <Mat c="#1b1218" r={0.15} />
              </mesh>
              <mesh position={[l * 0.24, 0.28, 0]} rotation-z={-l * 1.1} scale={[0.5, 1, 0.5]}>
                <sphereGeometry args={[0.1, 12, 10]} />
                <Mat c="#9a6238" />
              </mesh>
              {[[0.13, 0.46, -0.25, 0.3], [0.21, 0.52, -0.9, 0.17], [0.1, 0.55, 0.35, 0.16]].map(([x, y, a, h], i) => (
                <mesh key={i} position={[l * x, y, 0]} rotation-z={l * a}>
                  <capsuleGeometry args={[0.018, h, 4, 8]} />
                  <Mat c="#e2c39a" />
                </mesh>
              ))}
            </group>
          ))}
        </group>
        {/* marco, que tapa al reno por abajo */}
        {[[0, 0.58, 1.34, 0.12], [0, -0.6, 1.42, 0.16], [-0.62, 0, 0.12, 1.24], [0.62, 0, 0.12, 1.24], [0, 0, 0.05, 1.1], [0, 0.05, 1.16, 0.05]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.17]} castShadow>
            <boxGeometry args={[w, h, 0.1]} />
            <Mat c="#f0dcc6" />
          </mesh>
        ))}
      </group>
      {/* trozo de pared por delante del reno: solo se le ve por el cristal */}
      <mesh position={[-0.08, 1.4, -1.55]}>
        <planeGeometry args={[1.42, 0.72]} />
        <meshStandardMaterial map={texs.pared} roughness={0.95} />
      </mesh>

      {/* chimenea: por aquí se escapa */}
      <group position={[CHIMENEA.x, 0, 0]}>
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.56, 0.55, -1.36]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 1.1, 0.78]} />
            <Mat c={ladrillo} />
          </mesh>
        ))}
        <mesh position={[0, 2.95, -1.1]} castShadow receiveShadow>
          <boxGeometry args={[1.36, 3.7, 0.26]} />
          <Mat c={ladrillo} />
        </mesh>
        {[-1, 1].map((l) => (
          <mesh key={l} position={[l * 0.6, 2.95, -1.4]}>
            <boxGeometry args={[0.16, 3.7, 0.7]} />
            <Mat c={ladrillo} />
          </mesh>
        ))}
        <mesh position={[0, 0.6, -1.73]}>
          <planeGeometry args={[1, 1.2]} />
          <meshBasicMaterial color="#1a0a0c" />
        </mesh>
        <RoundedBox args={[1.6, 0.13, 0.5]} radius={0.03} position={[0, 1.16, -1.06]} castShadow>
          <Mat c="#6d3b2a" />
        </RoundedBox>
        {Array.from({ length: 15 }, (_, i) => (
          <mesh key={i} position={[-0.48 + (i % 5) * 0.24 + (Math.floor(i / 5) % 2) * 0.1, 1.5 + Math.floor(i / 5) * 0.62 + (i % 3) * 0.09, -0.968]}>
            <planeGeometry args={[0.19, 0.075]} />
            <Mat c={i % 2 ? '#b05c4c' : '#87392f'} />
          </mesh>
        ))}
        {/* leña y llamas */}
        {[-0.14, 0.14].map((x) => (
          <mesh key={x} position={[x * 0.6, 0.09, -1.5]} rotation={[Math.PI / 2, 0, 1.2 + x * 5]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.55, 12]} />
            <Mat c="#4d2a20" />
          </mesh>
        ))}
        {[[-0.12, 0.26, '#ff7a2a'], [0.12, 0.24, '#ff9434'], [0, 0.36, '#ffb84a'], [0.02, 0.2, '#ffe08a']].map(([x, h, c], i) => (
          <mesh key={i} ref={(m) => void (brasas.current[i] = m)} position={[x as number, 0.12 + (h as number) / 2, -1.52 + i * 0.03]}>
            <coneGeometry args={[0.1, h as number, 14]} />
            <meshBasicMaterial color={new THREE.Color(c as string).multiplyScalar(1.8)} toneMapped={false} />
          </mesh>
        ))}
        <pointLight ref={fuego} position={[0, 0.45, -1.05]} color="#ff9a4a" distance={4.4} decay={1.5} />
        {/* calcetines, ya vacíos */}
        {[[-0.42, '#c8283c'], [0, '#3f8f68']].map(([x, c]) => (
          <group key={x} position={[x as number, 0.96, -0.79]} rotation-z={0.06}>
            <mesh castShadow>
              <capsuleGeometry args={[0.065, 0.2, 4, 12]} />
              <Mat c={c as string} />
            </mesh>
            <mesh position={[0.05, -0.15, 0]} rotation-z={1.3}>
              <capsuleGeometry args={[0.062, 0.08, 4, 12]} />
              <Mat c={c as string} />
            </mesh>
            <mesh position-y={0.13} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.062, 0.028, 8, 18]} />
              <Mat c="#fff8f0" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Arbol() {
  const g = useMemo(() => geoPino(0), []);
  const luces = useRef<THREE.InstancedMesh>(null);
  const N = 46;
  const sitios = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: N }, (_, i) => {
      const k = i / N;
      const a = k * Math.PI * 2 * 5.2;
      const R = (1 - k) * 0.86 + 0.05;
      return [Math.cos(a) * R, 0.62 + k * 2.12, Math.sin(a) * R, r()];
    });
  }, []);
  useEffect(() => {
    const m = new THREE.Matrix4();
    sitios.forEach(([x, y, z], i) => luces.current!.setMatrixAt(i, m.makeTranslation(x, y, z)));
    luces.current!.instanceMatrix.needsUpdate = true;
    return () => g.dispose();
  }, [g, sitios]);
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const paleta = [[3, 1.9, 0.7], [2.8, 0.5, 0.6], [0.6, 1.9, 2.6], [0.8, 2.4, 1.1]];
    sitios.forEach(([, , , f], i) => {
      const b = 0.35 + 0.65 * Math.max(0, Math.sin(clock.elapsedTime * 2 + f * 12));
      const [r, v2, a] = paleta[i % 4];
      luces.current!.setColorAt(i, c.setRGB(r * b, v2 * b, a * b));
    });
    if (luces.current!.instanceColor) luces.current!.instanceColor.needsUpdate = true;
  });
  return (
    <group position={[-1.3, 0, -0.95]}>
      <mesh geometry={g} scale={[0.82, 0.76, 0.82]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.27, 0.21, 0.26, 20]} />
        <Mat c="#a8323e" />
      </mesh>
      {Array.from({ length: 15 }, (_, i) => {
        const k = i / 15;
        const a = i * 2.4 + 0.6;
        const R = (1 - k) * 0.8 + 0.08;
        return (
          <mesh key={i} position={[Math.cos(a) * R, 0.7 + k * 1.85, Math.sin(a) * R]} castShadow>
            <sphereGeometry args={[0.075, 16, 14]} />
            <meshStandardMaterial color={['#e2475a', '#f0c758', '#f5ead8'][i % 3]} roughness={0.2} metalness={0.35} />
          </mesh>
        );
      })}
      <instancedMesh ref={luces} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh position-y={2.98} rotation-y={0.3}>
        <octahedronGeometry args={[0.14, 0]} />
        <meshBasicMaterial color={[2.2, 1.6, 0.6]} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Sillon() {
  const c = '#7a5a8e';
  return (
    <group position={[SILLON.x, 0, SILLON.z]}>
      <RoundedBox args={[1.16, 0.36, 0.95]} radius={0.09} position={[0, 0.34, 0.02]} castShadow receiveShadow>
        <Mat c={c} />
      </RoundedBox>
      <RoundedBox args={[1.22, 1.28, 0.27]} radius={0.13} smoothness={5} position={[0, 0.98, -0.46]} rotation-x={-0.17} castShadow receiveShadow>
        <Mat c={c} />
      </RoundedBox>
      {[-1, 1].map((l) => (
        <group key={l}>
          <RoundedBox args={[0.24, 0.6, 0.94]} radius={0.1} smoothness={5} position={[l * 0.64, 0.46, 0.02]} castShadow receiveShadow>
            <Mat c="#86669b" />
          </RoundedBox>
          {[-0.36, 0.38].map((z) => (
            <mesh key={z} position={[l * 0.6, 0.07, z]}>
              <cylinderGeometry args={[0.045, 0.03, 0.16, 12]} />
              <Mat c="#4d2a20" />
            </mesh>
          ))}
        </group>
      ))}
      {/* caja de regalo haciendo de reposapiés */}
      <group position={[0, 0.2, 0.82]} rotation-y={0.1}>
        <RoundedBox args={[0.72, 0.4, 0.42]} radius={0.02} castShadow receiveShadow>
          <Mat c="#e9b7bf" />
        </RoundedBox>
        <mesh>
          <boxGeometry args={[0.1, 0.408, 0.428]} />
          <Mat c="#c8283c" />
        </mesh>
      </group>
    </group>
  );
}

/** Algo que se puede tocar: pega un bote y lleva una lucecita hasta que lo mira. */
function Objeto({ id, sitio, alto, radio, visto, activo, reloj, onTocar, children }: { id: Toque; sitio: [number, number, number]; alto: number; radio: number; visto: boolean; activo: boolean; reloj: R; onTocar: (t: Toque) => void; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const luz = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = reloj.current.mueve[id] ? (performance.now() - reloj.current.mueve[id]!) / 1000 : 9;
    const b = m < 0.55 ? Math.sin((m / 0.55) * Math.PI) : 0;
    g.current!.position.y = sitio[1] + b * 0.2;
    g.current!.rotation.z = m < 0.55 ? Math.sin(m * 24) * 0.12 * (1 - m / 0.55) : 0;
    const t = clock.elapsedTime + sitio[0] * 3;
    luz.current!.visible = activo && !visto;
    luz.current!.position.y = alto + Math.sin(t * 2.6) * 0.03;
    luz.current!.rotation.y = t * 1.6;
    luz.current!.scale.setScalar(0.062 + Math.sin(t * 5) * 0.008);
  });
  return (
    <group
      ref={g}
      position={sitio}
      onClick={(e) => {
        e.stopPropagation();
        onTocar(id);
      }}
    >
      {children}
      <mesh position-y={alto * 0.5} visible={false}>
        <sphereGeometry args={[radio, 10, 8]} />
      </mesh>
      <mesh ref={luz} renderOrder={5}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={[2.6, 1.9, 0.8]} toneMapped={false} depthTest={false} transparent />
      </mesh>
    </group>
  );
}

function Galletas() {
  const migas = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: 16 }, () => [(r() - 0.5) * 0.32, 0.575 + r() * 0.01, (r() - 0.5) * 0.32, 0.008 + r() * 0.016]);
  }, []);
  return (
    <group>
      <mesh position-y={0.25} castShadow>
        <cylinderGeometry args={[0.035, 0.05, 0.5, 12]} />
        <Mat c="#6d3b2a" />
      </mesh>
      <mesh position-y={0.52} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.05, 32]} />
        <Mat c="#8a4e36" />
      </mesh>
      <mesh position={[-0.04, 0.557, 0.04]}>
        <cylinderGeometry args={[0.2, 0.14, 0.025, 28]} />
        <Mat c="#fff8f0" r={0.3} />
      </mesh>
      {migas.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x - 0.03, y, z + 0.04]}>
          <dodecahedronGeometry args={[s, 0]} />
          <Mat c="#b06f35" />
        </mesh>
      ))}
      {/* lo único que ha perdonado: un pie de galleta */}
      <mesh position={[-0.07, 0.585, 0.07]} rotation={[Math.PI / 2, 0, 0.6]}>
        <capsuleGeometry args={[0.032, 0.05, 4, 10]} />
        <Mat c="#b06f35" />
      </mesh>
      <mesh position={[0.17, 0.64, -0.1]}>
        <cylinderGeometry args={[0.058, 0.048, 0.19, 18, 1, true]} />
        <meshPhysicalMaterial color="#e8f2ff" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.17, 0.585, -0.1]}>
        <cylinderGeometry args={[0.052, 0.046, 0.07, 18]} />
        <Mat c="#fffdf8" r={0.4} />
      </mesh>
    </group>
  );
}

function Lista() {
  const tex = useMemo(
    () =>
      lienzo(256, 512, (g) => {
        g.fillStyle = '#f7e8c8';
        g.fillRect(0, 0, 256, 512);
        g.strokeStyle = '#8a6a4a';
        g.lineWidth = 6;
        g.lineCap = 'round';
        const r = rng(9);
        for (let y = 60; y < 480; y += 40) {
          const aqui = y === 220;
          g.strokeStyle = aqui ? '#c8283c' : '#8a6a4a';
          g.beginPath();
          g.moveTo(34, y);
          g.lineTo(110 + r() * 60, y);
          g.stroke();
          g.beginPath();
          g.moveTo(192, y - 2);
          g.lineTo(202, y + 9);
          g.lineTo(224, y - 15);
          g.stroke();
          if (aqui) g.strokeRect(20, y - 24, 216, 46);
        }
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  // papel que se riza por los dos extremos
  const g = useMemo(() => {
    const q = new THREE.PlaneGeometry(0.4, 0.9, 4, 40);
    const p = q.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setXYZ(i, p.getX(i), 0.02 + Math.sin(y * 9) * 0.012 + Math.max(0, Math.abs(y) - 0.34) ** 1.4 * 1.6, -y);
    }
    q.computeVertexNormals();
    return q;
  }, []);
  return (
    <group rotation-y={0.35}>
      <mesh geometry={g} castShadow receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {[-0.46, 0.46].map((z) => (
        <mesh key={z} position={[0, 0.07, z]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[0.052, 0.052, 0.42, 18]} />
          <Mat c="#ecd7ac" />
        </mesh>
      ))}
    </group>
  );
}

function Bota() {
  return (
    <group rotation={[0, -0.7, 1.35]} position={[0.1, 0.15, 0]}>
      <mesh position-y={0.17} castShadow>
        <cylinderGeometry args={[0.155, 0.135, 0.34, 22]} />
        <Mat c="#2b2230" r={0.42} />
      </mesh>
      <mesh position-y={0.35} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.148, 0.05, 10, 26]} />
        <Mat c="#fff8f0" />
      </mesh>
      <mesh position-y={0.349}>
        <cylinderGeometry args={[0.13, 0.13, 0.01, 20]} />
        <meshBasicMaterial color="#120a14" />
      </mesh>
      <mesh position={[0, 0, 0.1]} scale={[0.95, 0.72, 1.6]} castShadow>
        <sphereGeometry args={[0.15, 22, 16]} />
        <Mat c="#2b2230" r={0.42} />
      </mesh>
      <mesh position={[0, -0.1, 0.08]}>
        <boxGeometry args={[0.2, 0.03, 0.38]} />
        <Mat c="#6b4a3a" />
      </mesh>
    </group>
  );
}

function Papeles() {
  const bolas = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 7 }, (_, i) => {
      const g = new THREE.IcosahedronGeometry(0.1 + r() * 0.05, 1).toNonIndexed();
      const p = g.attributes.position;
      const h = new Map<string, number>();
      for (let k = 0; k < p.count; k++) {
        const c = [p.getX(k), p.getY(k), p.getZ(k)].map((x) => x.toFixed(3)).join();
        if (!h.has(c)) h.set(c, 0.72 + r() * 0.5);
        const f = h.get(c)!;
        p.setXYZ(k, p.getX(k) * f, p.getY(k) * f, p.getZ(k) * f);
      }
      g.computeVertexNormals();
      return { g, p: [-0.52 + i * 0.17 + (r() - 0.5) * 0.06, 0.1 + (i % 3 === 1 ? 0.06 : 0), (r() - 0.5) * 0.34] as [number, number, number], c: ['#e2475a', '#f0c758', '#3f8f68', '#e9b7bf'][i % 4] };
    });
  }, []);
  return (
    <group>
      {/* caja abierta y su tapa, tirada */}
      <group position={[0.16, 0.13, -0.05]} rotation-y={0.45}>
        {[[0, 0.17, 0.34, 0.02], [0, -0.17, 0.34, 0.02], [0.17, 0, 0.02, 0.34], [-0.17, 0, 0.02, 0.34]].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 0, z]} castShadow>
            <boxGeometry args={[w, 0.26, d]} />
            <Mat c="#4f7fae" />
          </mesh>
        ))}
        <mesh position-y={-0.1}>
          <boxGeometry args={[0.32, 0.02, 0.32]} />
          <Mat c="#2f4f73" />
        </mesh>
      </group>
      <mesh position={[-0.3, 0.09, 0.02]} rotation={[0.35, 0.5, 0.3]} castShadow>
        <boxGeometry args={[0.4, 0.07, 0.4]} />
        <Mat c="#5e90c2" />
      </mesh>
      {bolas.map((b, i) => (
        <mesh key={i} geometry={b.g} position={b.p} castShadow>
          <meshStandardMaterial color={b.c} roughness={0.7} flatShading />
        </mesh>
      ))}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[0.44 + l * 0.055, 0.1, 0.16]} rotation={[0.6, 0, l * 0.7]} scale={[1, 0.62, 1]}>
          <torusGeometry args={[0.07, 0.02, 8, 20]} />
          <Mat c="#f0c758" r={0.35} />
        </mesh>
      ))}
    </group>
  );
}

const SOLAPA = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.31, 0.21), new THREE.Vector2(0, -0.05), new THREE.Vector2(0.31, 0.21)]));

/** Carta que baja planeando y hollín de la chimenea. */
function Escapada({ reloj, onPosada }: { reloj: R; onPosada: () => void }) {
  const carta = useRef<THREE.Group>(null);
  const humo = useRef<(THREE.Mesh | null)[]>([]);
  const hecho = useRef<Record<string, boolean>>({});
  const semilla = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 16 }, () => [r() * 6.28, 0.5 + r() * 0.8, 0.09 + r() * 0.12, r()]);
  }, []);
  useFrame(({ camera }) => {
    const s = reloj.current.huida ? (performance.now() - reloj.current.huida) / 1000 : 0;
    if (!s) hecho.current = {};
    const una = (k: string, en: number, f: () => void) => {
      // solo en el momento: al volver a la puerta ya leída no se repite nada
      if (s >= en && s < en + 2 && !hecho.current[k]) {
        hecho.current[k] = true;
        f();
      }
    };
    una('susto', 0.01, golpe);
    for (let i = 0; i < 4; i++) una(`p${i}`, H.corre + ((i + 1) * (H.llega - H.corre)) / 4, tecla);
    una('sube', H.sube, fiu);
    una('posa', H.posa, onPosada);

    const c = carta.current!;
    const k = c01((s - H.carta) / (H.posa - H.carta));
    c.visible = s > H.carta;
    // vaivén de hoja, cada vez más corto
    c.position.set(THREE.MathUtils.lerp(0.95, 0, tramo(k, 0, 0.9)) + Math.sin(k * 15) * 0.42 * (1 - k), THREE.MathUtils.lerp(1.25, 0.75, k), THREE.MathUtils.lerp(-0.6, 2.1, tramo(k, 0, 0.8)));
    c.lookAt(camera.position);
    c.rotateZ(Math.cos(k * 15) * 0.5 * (1 - k) - 0.06);
    c.scale.setScalar(0.5 + k * 0.6);

    humo.current.forEach((m, i) => {
      if (!m) return;
      const [a, v2, r, d] = semilla[i];
      const q = (s - H.sube - d * 0.15) / 1.5;
      m.visible = q > 0 && q < 1;
      const e = 1 - (1 - c01(q)) ** 2.5;
      m.position.set(CHIMENEA.x + Math.cos(a) * v2 * e * 0.75, 0.35 + Math.abs(Math.sin(a)) * v2 * 0.7 * e, -0.95 + e * 0.9);
      m.scale.setScalar(r * (0.5 + e * 1.7));
      (m.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - c01(q)) ** 1.2;
    });
  });
  return (
    <>
      <group ref={carta} visible={false}>
        <mesh castShadow>
          <boxGeometry args={[0.62, 0.42, 0.012]} />
          <Mat c="#fffaf0" />
        </mesh>
        <mesh position-z={0.008} geometry={SOLAPA}>
          <meshStandardMaterial color="#e6d3b0" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.03, 0.012]}>
          <circleGeometry args={[0.055, 24]} />
          <Mat c="#c8283c" r={0.4} />
        </mesh>
      </group>
      {semilla.map((_, i) => (
        <mesh key={i} ref={(m) => void (humo.current[i] = m)} visible={false}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#5a4a52" roughness={1} transparent depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

const PISTAS: { id: Pista; sitio: [number, number, number]; alto: number; radio: number; hijo: ReactNode }[] = [
  { id: 'galletas', sitio: [-1.08, 0, 0.42], alto: 0.92, radio: 0.4, hijo: <Galletas /> },
  { id: 'lista', sitio: [-0.86, 0.01, 1.42], alto: 0.34, radio: 0.4, hijo: <Lista /> },
  { id: 'papel', sitio: [0.06, 0, 1.72], alto: 0.5, radio: 0.4, hijo: <Papeles /> },
  { id: 'bota', sitio: [0.98, 0, 1.45], alto: 0.5, radio: 0.36, hijo: <Bota /> },
];

export default function SalonNoel({ reloj, vistas, abierto, onTocar, onPosada }: { reloj: R; vistas: Pista[]; abierto: boolean; onTocar: (t: Toque) => void; onPosada: () => void }) {
  const { camera, size } = useThree();
  const estrella = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const c = camera as THREE.PerspectiveCamera;
    const s = reloj.current.huida ? (performance.now() - reloj.current.huida) / 1000 : 0;
    const t = clock.elapsedTime;
    if (c.fov !== 34) c.fov = 34;
    const tan = Math.tan(THREE.MathUtils.degToRad(17));
    // caben 3,3 a lo ancho y todo el salón a lo alto
    const d = Math.max(1.68 / (tan * (size.width / size.height)), 2.05 / tan);
    const temblor = s > H.sube && s < H.fuera + 0.4 ? 0.035 : s > 0 && s < 0.3 ? 0.03 : 0;
    c.position.set(Math.sin(t * 0.32) * 0.16 + Math.sin(t * 53) * temblor, 0.98 + d * 0.36 + Math.cos(t * 47) * temblor, d * 0.94 + 0.7);
    c.lookAt(0, 1.02, 0.1);
    c.updateProjectionMatrix();
    const e = estrella.current!;
    e.visible = abierto && !s;
    e.position.set(1.02, 1.02 + Math.sin(t * 2.6) * 0.04, 0.52);
    e.rotation.y = t * 1.8;
    e.scale.setScalar(0.09 + Math.sin(t * 5) * 0.012);
  });

  return (
    <>
      <color attach="background" args={['#2a1424']} />
      <hemisphereLight args={['#ffe3d2', '#4a2a44', 1.15]} />
      <directionalLight position={[-2.6, 5.2, 5]} intensity={2} color="#fff0dc" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2.6} shadow-camera-right={2.6} shadow-camera-top={3.2} shadow-camera-bottom={-2.2} shadow-camera-far={14} shadow-normalBias={0.025} shadow-bias={-0.0004} />
      <Habitacion reloj={reloj} />
      <Arbol />
      <Sillon />
      <Noel reloj={reloj} onTocar={onTocar} />
      {PISTAS.map((o) => (
        <Objeto key={o.id} {...o} visto={vistas.includes(o.id)} activo reloj={reloj} onTocar={onTocar}>
          {o.hijo}
        </Objeto>
      ))}
      <mesh ref={estrella} renderOrder={5}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={[2.6, 1.9, 0.8]} toneMapped={false} depthTest={false} transparent />
      </mesh>
      <Escapada reloj={reloj} onPosada={onPosada} />
    </>
  );
}
