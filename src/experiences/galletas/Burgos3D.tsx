import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { galletas } from '../../content/galletas';
import { Cielo, Copos } from '../camino/Escena';
import { geoHastial } from '../camino/formas';
import { Luz, encendido } from '../camino/Lugares';
import { FIN } from '../camino/terreno';
import { granoNieve } from '../camino/texturas';
import { azar } from '../cielo';
import type { Galleta } from './adornos';
import { Galleta3D, Gominola, HIELO, Masa } from './Galleta3D';
import { baston, espiral, nombre } from './pinturas';

type V3 = [number, number, number];
const dulces = ['#d6384f', '#2f9a6a', '#eda52e', '#9b7be0', '#f3a5bb'];
const Hielo = ({ c = HIELO }: { c?: string }) => <meshStandardMaterial color={c} roughness={0.42} />;
/** Azúcar fundido: así son las ventanas de una casa de jengibre. */
const Caramelo = ({ k = 1.5 }: { k?: number }) => <meshBasicMaterial color={encendido('#ffb04e', k)} />;

const altura = (x: number, z: number) => 0.22 * Math.sin(x * 0.55 + z * 0.3) * THREE.MathUtils.smoothstep(Math.abs(x) + Math.max(0, -z - 6), 3, 9) + 0.05 * Math.sin(x * 1.3 - z * 0.9);

/** Hilo de glaseado entre puntos. */
function Hilo({ p, r = 0.05 }: { p: V3[]; r?: number }) {
  const geo = useMemo(() => {
    const c = new THREE.CurvePath<THREE.Vector3>();
    const v = p.map((q) => new THREE.Vector3(...q));
    v.slice(1).forEach((b, i) => c.add(new THREE.LineCurve3(v[i], b)));
    return new THREE.TubeGeometry(c as unknown as THREE.Curve<THREE.Vector3>, v.length * 14, r, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <mesh geometry={geo} castShadow>
      <Hielo />
    </mesh>
  );
}

/** Goterones de glaseado que cuelgan de un alero. */
function Goteo({ de, a, n, semilla = 0 }: { de: V3; a: V3; n: number; semilla?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const largo = 0.05 + azar(i + semilla) * 0.24;
        return (
          <mesh key={i} position={[de[0] + (a[0] - de[0]) * t, de[1] + (a[1] - de[1]) * t - largo / 2, de[2] + (a[2] - de[2]) * t]} castShadow>
            <capsuleGeometry args={[0.055 + azar(i + semilla + 5) * 0.03, largo, 4, 10]} />
            <Hielo />
          </mesh>
        );
      })}
    </>
  );
}

function Ventana({ p, w = 0.5, h = 0.6 }: { p: V3; w?: number; h?: number }) {
  return (
    <group position={p}>
      <mesh>
        <planeGeometry args={[w, h]} />
        <Caramelo />
      </mesh>
      {[[0, h / 2, w + 0.1, 0.08], [0, -h / 2, w + 0.18, 0.1], [-w / 2, 0, 0.08, h], [w / 2, 0, 0.08, h], [0, 0, 0.05, h], [0, 0, w, 0.05]].map(([x, y, a, b], i) => (
        <RoundedBox key={i} args={[a, b, 0.09]} radius={0.025} position={[x, y, 0.02]}>
          <Hielo />
        </RoundedBox>
      ))}
    </group>
  );
}

/** Casa de jengibre. La principal tiene la puerta abierta y el tejado lleno de gominolas. */
function CasaJengibre({ p, giro = 0, k = 1, principal, semilla = 0 }: { p: V3; giro?: number; k?: number; principal?: boolean; semilla?: number }) {
  const w = 3;
  const alto = 2;
  const cumbre = 1.7;
  const fondo = 2.6;
  const hastial = useMemo(() => geoHastial(w, alto, cumbre, fondo), []);
  const faldon = Math.hypot(w / 2, cumbre) + 0.42;
  const pend = Math.atan2(cumbre, w / 2);
  const f = fondo / 2;
  const alero = alto - 0.36;
  return (
    <group position={[p[0], altura(p[0], p[2]) + p[1] - 0.05, p[2]]} rotation-y={giro} scale={k}>
      <mesh position-y={alto / 2} castShadow receiveShadow>
        <boxGeometry args={[w, alto, fondo]} />
        <Masa tono={0.95 + azar(semilla) * 0.2} />
      </mesh>
      <mesh geometry={hastial} castShadow receiveShadow>
        <Masa tono={0.95 + azar(semilla) * 0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * w) / 4 + s * 0.1, alto + cumbre / 2 + 0.02, 0]} rotation-z={-s * pend}>
          <mesh castShadow>
            <boxGeometry args={[faldon, 0.14, fondo + 0.6]} />
            <Masa tono={0.72} />
          </mesh>
          <RoundedBox args={[faldon + 0.08, 0.2, fondo + 0.7]} radius={0.09} smoothness={3} position-y={0.14} castShadow receiveShadow>
            <Hielo />
          </RoundedBox>
          {principal &&
            [0, 1, 2].map((c) =>
              [0, 1, 2, 3].map((z) => (
                <group key={`${c}${z}`} position={[-0.75 + c * 0.7, 0.23, -1.15 + z * 0.72 + (c % 2) * 0.3]} rotation-x={-Math.PI / 2}>
                  <Gominola c={dulces[(c * 2 + z + (s > 0 ? 1 : 0)) % 5]} r={0.13} />
                </group>
              )),
            )}
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* goterones por el alero y por el hastial */}
          <Goteo de={[s * (w / 2 + 0.32), alero + 0.12, -f - 0.3]} a={[s * (w / 2 + 0.32), alero + 0.12, f + 0.3]} n={11} semilla={semilla + s * 9} />
          <Goteo de={[s * (w / 2 + 0.25), alero + 0.2, f + 0.3]} a={[s * 0.1, alto + cumbre - 0.04, f + 0.3]} n={9} semilla={semilla + s * 17} />
          <Hilo p={[[s * (w / 2), 0, f + 0.02], [s * (w / 2), alto, f + 0.02]]} r={0.06} />
        </group>
      ))}
      <Hilo p={[[-w / 2, 0.05, f + 0.02], [w / 2, 0.05, f + 0.02]]} r={0.06} />
      {/* chimenea */}
      <group position={[0.85, alto + 1.35, -0.5]}>
        <mesh castShadow>
          <boxGeometry args={[0.46, 1.25, 0.46]} />
          <Masa tono={0.85} />
        </mesh>
        <RoundedBox args={[0.62, 0.2, 0.62]} radius={0.09} position-y={0.66} castShadow>
          <Hielo />
        </RoundedBox>
        <Humo />
      </group>
      <mesh position={[0, alto + 0.62, f + 0.03]}>
        <circleGeometry args={[0.27, 28]} />
        <Caramelo />
      </mesh>
      <mesh position={[0, alto + 0.62, f + 0.05]}>
        <torusGeometry args={[0.28, 0.06, 10, 30]} />
        <Hielo />
      </mesh>
      {principal ? (
        <>
          <PuertaAbierta z={f} />
          <Ventana p={[-1.02, 1.1, f + 0.03]} w={0.46} h={0.56} />
          <Ventana p={[1.02, 1.1, f + 0.03]} w={0.46} h={0.56} />
        </>
      ) : (
        <>
          <Ventana p={[-0.72, 1.2, f + 0.03]} />
          <Ventana p={[0.72, 1.2, f + 0.03]} />
          <Ventana p={[0, 0.45, f + 0.03]} w={0.46} h={0.8} />
        </>
      )}
    </group>
  );
}

function PuertaAbierta({ z }: { z: number }) {
  const [hueco, marco] = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0);
    s.lineTo(-0.42, 0.95);
    s.absarc(0, 0.95, 0.42, Math.PI, 0, true);
    s.lineTo(0.42, 0);
    const c = new THREE.CatmullRomCurve3(s.getSpacedPoints(30).map((p) => new THREE.Vector3(p.x, p.y, 0)));
    return [new THREE.ShapeGeometry(s, 20), new THREE.TubeGeometry(c, 60, 0.07, 10)];
  }, []);
  return (
    <group position-z={z}>
      <mesh geometry={hueco} position-z={0.02}>
        <Caramelo k={1.9} />
      </mesh>
      <mesh geometry={marco} position-z={0.03} castShadow>
        <Hielo />
      </mesh>
      {/* la hoja, abierta hacia fuera */}
      <group position={[-0.44, 0, 0.05]} rotation-y={-2.1}>
        <mesh geometry={hueco} position={[0.42, 0, 0]} castShadow>
          <meshStandardMaterial color="#2f8a63" side={THREE.DoubleSide} roughness={0.5} />
        </mesh>
      </group>
      <Luz p={[0, 0.7, 0.5]} t={3.6} o={0.45} color="#ffb04e" />
      <pointLight position={[0, 0.8, 1.2]} color="#ffab4c" intensity={11} distance={6} />
    </group>
  );
}

function Humo() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current!.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.22 + i / 4) % 1;
      c.position.set(Math.sin(t * 4 + i) * 0.12 + t * 0.5, 0.8 + t * 1.9, 0);
      c.scale.setScalar(0.5 + t * 1.3);
      ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.3 * Math.sin(Math.PI * t);
    });
  });
  return (
    <group ref={ref}>
      {[0, 1, 2, 3].map((i) => (
        <Luz key={i} p={[0, 1, 0]} color="#e9d8ff" o={0} />
      ))}
    </group>
  );
}

/** La catedral, toda de masa y glaseado. */
function CatedralJengibre({ p }: { p: V3 }) {
  const ojiva = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.5, -0.8);
    s.lineTo(-0.5, 0.35);
    s.quadraticCurveTo(-0.42, 0.85, 0, 1.15);
    s.quadraticCurveTo(0.42, 0.85, 0.5, 0.35);
    s.lineTo(0.5, -0.8);
    s.closePath();
    const c = new THREE.CatmullRomCurve3(s.getSpacedPoints(36).slice(0, 36).map((q) => new THREE.Vector3(q.x, q.y, 0)), true);
    return { hueco: new THREE.ShapeGeometry(s, 16), marco: new THREE.TubeGeometry(c, 90, 0.09, 8, true) };
  }, []);
  const Ojiva = ({ q, k, luz = true }: { q: V3; k: number; luz?: boolean }) => (
    <group position={q} scale={k}>
      <mesh geometry={ojiva.hueco}>{luz ? <Caramelo k={1.35} /> : <meshStandardMaterial color="#6a3418" />}</mesh>
      <mesh geometry={ojiva.marco} position-z={0.03} castShadow>
        <Hielo />
      </mesh>
    </group>
  );
  return (
    <group position={p} rotation-y={-0.2} scale={0.8}>
      <mesh position={[0, 2.9, -2.4]} castShadow>
        <boxGeometry args={[4.6, 5.8, 5]} />
        <Masa tono={0.85} />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 6.2, 2]} />
        <Masa />
      </mesh>
      <Hilo p={[[-1.7, 6.2, 1.05], [0, 7.5, 1.05], [1.7, 6.2, 1.05]]} r={0.12} />
      <mesh position={[0, 6.2, 0.1]} geometry={useMemo(() => geoHastial(3.2, 0, 1.25, 1.7), [])} castShadow>
        <Masa />
      </mesh>
      {/* rosetón de caramelo */}
      <group position={[0, 4.3, 1.04]}>
        <mesh>
          <circleGeometry args={[0.88, 40]} />
          <Caramelo k={1.5} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.92, 0.11, 10, 44]} />
          <Hielo />
        </mesh>
        <mesh position-z={0.02}>
          <torusGeometry args={[0.3, 0.05, 8, 26]} />
          <Hielo />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 4) * 0.6, Math.sin((i * Math.PI) / 4) * 0.6, 0.02]} rotation-z={(i * Math.PI) / 4}>
            <boxGeometry args={[0.58, 0.06, 0.06]} />
            <Hielo />
          </mesh>
        ))}
      </group>
      <Ojiva q={[0, 1.15, 1.04]} k={1.05} />
      {[-1.02, 1.02].map((x) => (
        <Ojiva key={x} q={[x, 0.95, 1.04]} k={0.62} luz={false} />
      ))}
      <Goteo de={[-1.6, 5.7, 1.06]} a={[1.6, 5.7, 1.06]} n={12} semilla={40} />
      {[-2.75, 2.75].map((x, t) => (
        <group key={x} position-x={x}>
          <mesh position-y={4} castShadow receiveShadow>
            <boxGeometry args={[2.3, 8, 2.4]} />
            <Masa tono={1.05} />
          </mesh>
          {[-1.15, 1.15].map((d) => (
            <Hilo key={d} p={[[d, 0, 1.22], [d, 8, 1.22]]} r={0.09} />
          ))}
          {[2, 4.5, 6.9].map((y, i) => (
            <group key={y}>
              <Ojiva q={[-0.5, y, 1.24]} k={0.62} luz={(i + t) % 3 !== 0} />
              <Ojiva q={[0.5, y, 1.24]} k={0.62} luz={(i + t) % 3 !== 1} />
            </group>
          ))}
          {[3.2, 5.7].map((y) => (
            <Hilo key={y} p={[[-1.18, y, 1.24], [1.18, y, 1.24]]} r={0.07} />
          ))}
          <RoundedBox args={[2.75, 0.32, 2.85]} radius={0.12} smoothness={3} position-y={8.1} castShadow>
            <Hielo />
          </RoundedBox>
          <Goteo de={[-1.2, 8, 1.36]} a={[1.2, 8, 1.36]} n={9} semilla={60 + t * 11} />
          {[[-1.1, 1.1], [1.1, 1.1], [-1.1, -1.1], [1.1, -1.1]].map(([a, b], i) => (
            <group key={i} position={[a, 8.2, b]}>
              <mesh position-y={0.7} castShadow>
                <coneGeometry args={[0.26, 1.5, 10]} />
                <Hielo />
              </mesh>
              <mesh position-y={1.5}>
                <sphereGeometry args={[0.12, 12, 10]} />
                <meshStandardMaterial color={dulces[(i + t) % 5]} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <Aguja />
          <mesh position-y={14.1}>
            <sphereGeometry args={[0.3, 18, 14]} />
            <meshStandardMaterial color={t ? '#2f9a6a' : '#d6384f'} emissive={t ? '#2f9a6a' : '#d6384f'} emissiveIntensity={0.5} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Aguja: cono de galleta con espirales cruzadas de glaseado. */
function Aguja() {
  const espirales = useMemo(
    () =>
      [1, -1].flatMap((s) =>
        [0, 1, 2].map((k) => {
          const v = Array.from({ length: 50 }, (_, i) => {
            const t = i / 49;
            const a = s * t * 5 + (k * Math.PI * 2) / 3;
            const r = 1.16 * (1 - t) + 0.03;
            return new THREE.Vector3(Math.cos(a) * r, 8.2 + t * 5.7, Math.sin(a) * r);
          });
          return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), 90, 0.05, 6);
        }),
      ),
    [],
  );
  return (
    <group>
      <mesh position-y={11.05} castShadow>
        <coneGeometry args={[1.15, 5.8, 20]} />
        <Masa tono={1.1} />
      </mesh>
      {espirales.map((g, i) => (
        <mesh key={i} geometry={g}>
          <Hielo />
        </mesh>
      ))}
    </group>
  );
}

/** Abeto de merengue: roscas de glaseado cada vez más pequeñas. */
function Merengue({ p, k = 1, c = '#4f9a78', grande }: { p: V3; k?: number; c?: string; grande?: boolean }) {
  const n = 7;
  return (
    <group position={[p[0], altura(p[0], p[2]) + p[1], p[2]]} scale={k}>
      {Array.from({ length: n }, (_, i) => {
        const r = 0.92 * (1 - i / n) + 0.06;
        return (
          <mesh key={i} position-y={0.28 + i * 0.36} rotation={[Math.PI / 2 + 0.07, 0.05, i]} scale={[1, 1, 1.15]} castShadow receiveShadow>
            <torusGeometry args={[r * 0.55, r * 0.46, 14, 26]} />
            <meshStandardMaterial color={c} roughness={0.55} />
          </mesh>
        );
      })}
      <mesh position-y={2.92} castShadow>
        <coneGeometry args={[0.13, 0.42, 14]} />
        <meshStandardMaterial color={c} roughness={0.55} />
      </mesh>
      {Array.from({ length: grande ? 30 : 9 }, (_, i) => {
        const t = (i + 0.5) / (grande ? 30 : 9);
        const r = 0.98 * (1 - t) + 0.1;
        const q: V3 = [Math.cos(i * 2.4) * r, 0.35 + t * 2.4, Math.sin(i * 2.4) * r];
        return (
          <mesh key={i} position={q}>
            <sphereGeometry args={[0.062, 12, 10]} />
            {grande && i % 2 ? <meshBasicMaterial color={encendido('#ffc873', 2.2)} /> : <meshStandardMaterial color={grande ? dulces[i % 5] : HIELO} roughness={0.3} />}
          </mesh>
        );
      })}
      {grande && (
        <mesh position-y={3.25}>
          <octahedronGeometry args={[0.24]} />
          <meshBasicMaterial color={encendido('#ffdf9a', 2.2)} />
        </mesh>
      )}
    </group>
  );
}

function Baston({ p, giro = 0, k = 1 }: { p: V3; giro?: number; k?: number }) {
  const [geo, tex] = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.6, 0], [0, 1.2, 0], [0.06, 1.48, 0], [0.26, 1.62, 0], [0.46, 1.48, 0], [0.5, 1.25, 0]].map((v) => new THREE.Vector3(...(v as V3))));
    return [new THREE.TubeGeometry(c, 60, 0.095, 14), baston()];
  }, []);
  return (
    <mesh geometry={geo} position={[p[0], altura(p[0], p[2]), p[2]]} rotation={[0, giro, 0.05]} scale={k} castShadow>
      <meshStandardMaterial map={tex} roughness={0.25} />
    </mesh>
  );
}

function Piruleta({ p, c, k = 1, giro = 0 }: { p: V3; c: string; k?: number; giro?: number }) {
  const tex = useMemo(() => espiral(c), [c]);
  return (
    <group position={[p[0], altura(p[0], p[2]), p[2]]} scale={k} rotation={[0, giro, -0.06]}>
      <mesh position-y={0.6} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 1.3, 10]} />
        <Hielo />
      </mesh>
      <mesh position-y={1.6} rotation-x={Math.PI / 2} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.15, 40]} />
        {[0, 1, 2].map((i) => (i ? <meshStandardMaterial key={i} attach={`material-${i}`} map={tex} roughness={0.2} /> : <meshStandardMaterial key={i} attach="material-0" color={c} roughness={0.2} />))}
      </mesh>
    </group>
  );
}

/** Camino de barquillo que sale de la puerta y hace una curva. */
const camino = new THREE.CatmullRomCurve3([[-2.75, 0, -3.1], [-2.5, 0, -1.9], [-1.2, 0, -0.5], [0.2, 0, 0.9], [0.6, 0, 2.6], [0.3, 0, 6], [0, 0, 10]].map((v) => new THREE.Vector3(...(v as V3))));

function Suelo() {
  const [suelo, losas, grano] = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 70, 120, 100).rotateX(-Math.PI / 2).translate(0, 0, -20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const l = Array.from({ length: 34 }, (_, i) => {
      const t = (i + 0.3) / 34;
      const c = camino.getPointAt(t);
      const d = camino.getTangentAt(t);
      const ancho = 0.42 + t * 0.5;
      const s = (azar(i + 4) - 0.5) * 0.16;
      return { p: [c.x - d.z * s, altura(c.x, c.z) + 0.03, c.z + d.x * s] as V3, g: Math.atan2(d.x, d.z) + (azar(i * 2) - 0.5) * 0.16, w: ancho * (1.7 + azar(i + 9) * 0.3) };
    });
    const n = granoNieve();
    n.repeat.set(22, 18);
    return [g, l, n];
  }, []);
  return (
    <>
      <mesh geometry={suelo} receiveShadow>
        <meshStandardMaterial color="#f1f2fc" bumpMap={grano} bumpScale={2.5} roughness={0.9} />
      </mesh>
      {losas.map((l, i) => (
        <RoundedBox key={i} args={[l.w, 0.09, 0.32]} radius={0.035} position={l.p} rotation-y={l.g} castShadow receiveShadow>
          <Masa tono={0.95 + azar(i) * 0.35} />
        </RoundedBox>
      ))}
    </>
  );
}

const ANDAR = 4.6;

/** Una galleta sale por la puerta, recorre el camino a saltitos y se planta delante. Si la tocas, brinca. */
function Andante({ g, i }: { g: Galleta; i: number }) {
  const ref = useRef<THREE.Group>(null);
  const dentro = useRef<THREE.Group>(null);
  const t0 = useRef(performance.now() + 700 + i * 1300);
  const brinco = useRef(-1);
  const tex = useMemo(() => nombre(galletas.nombres[i]), [i]);
  const quieto = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const ruta = useMemo(() => {
    const fin: V3 = i ? [1.08, 0, 1.35] : [-0.98, 0, 2.15];
    return new THREE.CatmullRomCurve3([[-2.82, 0, -3.6], [-2.6, 0, -2.2], [-1.4, 0, -0.75], i ? [0.1, 0, 0.35] : [-0.9, 0, 0.6], fin].map((v) => new THREE.Vector3(...(v as V3))));
  }, [i]);

  useFrame(({ clock }) => {
    const t = quieto ? 1 : THREE.MathUtils.clamp((performance.now() - t0.current) / 1000 / ANDAR, 0, 1);
    const e = t * (1.35 - 0.35 * t);
    const p = ruta.getPointAt(Math.min(1, e));
    const d = ruta.getTangentAt(Math.min(1, e));
    const andando = t > 0 && t < 1 ? 1 : 0;
    const paso = t * ANDAR * 5.4;
    const k = 0.42 + 0.58 * THREE.MathUtils.smoothstep(e, 0, 0.75);
    const r = ref.current!;
    r.visible = t > 0;
    r.position.set(p.x, altura(p.x, p.z) + 1.19 * k + Math.abs(Math.sin(paso)) * 0.2 * andando * k, p.z);
    r.scale.setScalar(k);
    const giro = Math.atan2(d.x, d.z) * 0.6 * (1 - THREE.MathUtils.smoothstep(t, 0.75, 1)) + (i ? -0.16 : 0.12) * t;
    const c = dentro.current!;
    c.rotation.set(0, giro, Math.sin(paso) * 0.13 * andando + (1 - andando) * Math.sin(clock.elapsedTime * 1.5 + i * 1.7) * 0.025);
    c.position.y = 0;
    if (brinco.current >= 0) {
      const b = (performance.now() - brinco.current) / 900;
      if (b >= 1) brinco.current = -1;
      else {
        c.position.y = Math.sin(Math.PI * b) * 0.75;
        c.rotation.y += b * b * (3 - 2 * b) * Math.PI * 2;
      }
    }
  });

  return (
    <group ref={ref} visible={false}>
      <group
        ref={dentro}
        onClick={(e) => {
          e.stopPropagation();
          if (brinco.current < 0) brinco.current = performance.now();
        }}
      >
        <group position-z={-0.1}>
          <Galleta3D g={g} />
        </group>
      </group>
      <sprite position={[0, -1.16, 0.5]} scale={[1.05, 0.33, 1]} renderOrder={5}>
        <spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} fog={false} />
      </sprite>
    </group>
  );
}

/** El Burgos de jengibre, con la casa a un lado y la catedral al otro. */
export function Burgos3D({ hechas, sombras }: { hechas: Galleta[]; sombras: boolean }) {
  const dist = useRef(FIN);
  const sol = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    sol.current!.target.position.set(0, 0, -3);
    sol.current!.target.updateMatrixWorld();
  }, []);
  return (
    <>
      <fog attach="fog" args={['#a8688c', 16, 75]} />
      <hemisphereLight args={['#cfd2ff', '#b98fae', 1.75]} />
      <directionalLight ref={sol} position={[8, 10, 8]} intensity={2.1} color="#ffd9c2" castShadow={sombras} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.04} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-14, 14, 14, -9, 0.5, 45]} />
      </directionalLight>
      <directionalLight position={[-8, 6, -12]} intensity={0.8} color="#c79cff" />
      <Cielo dist={dist} />
      <Suelo />
      <CasaJengibre p={[-2.9, 0, -4.4]} giro={0.2} principal />
      <CatedralJengibre p={[3.1, -0.1, -14]} />
      <CasaJengibre p={[-7.6, 0, -11]} giro={0.5} k={0.95} semilla={3} />
      <CasaJengibre p={[8.6, 0, -8.5]} giro={-0.5} k={0.9} semilla={7} />
      <CasaJengibre p={[-4, 0, -17]} giro={0.2} semilla={11} />
      <Merengue p={[3.15, -0.05, -2.4]} k={1.05} grande />
      <Merengue p={[-6, 0, -3.6]} k={0.85} c="#6fae93" />
      <Merengue p={[-5.4, 0, -8]} k={1.1} c="#4f9a78" />
      <Merengue p={[5.9, 0, -5.4]} k={0.7} c="#f0b3c4" />
      <Merengue p={[0.3, 0, -8.2]} k={0.75} c="#6fae93" />
      <Baston p={[-1.05, 0, -2.75]} giro={0.2} />
      <Baston p={[-4.35, 0, -2.35]} giro={2.9} k={0.92} />
      <Piruleta p={[1.55, 0, -3.5]} c="#9b7be0" k={0.95} giro={-0.2} />
      <Piruleta p={[-3.7, 0, 0.1]} c="#2f9a6a" k={0.8} giro={0.35} />
      {[[2.35, 0.3, 0], [2.7, 0.75, 2], [-2.35, 1.3, 4], [2.2, 3.1, 1]].map(([x, z, c]) => (
        <group key={x} position={[x, altura(x, z), z]} rotation-x={-Math.PI / 2}>
          <Gominola c={dulces[c]} r={0.17} />
        </group>
      ))}
      {hechas.map((g, i) => (
        <Andante key={i} g={g} i={i} />
      ))}
      <Copos />
    </>
  );
}
