import { RoundedBox } from '@react-three/drei';
import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { paradas } from '../../content/viaje';
import { azar } from '../cielo';
import { geoHastial, geoMontana, geoPino } from './formas';
import { agujaGotica, brillo, cartel, fachada, portada, torreGotica } from './texturas';
import { FIN, TRAMO, altura, punto, rumbo } from './terreno';

type V3 = [number, number, number];
/** Color por encima de 1: es lo que hace que el resplandor lo coja. */
export const encendido = (c: string, k = 2.2) => new THREE.Color(c).multiplyScalar(k);

let _brillo: THREE.Texture | null = null;
export const texBrillo = () => (_brillo ??= brillo());

export function Luz({ p, color = '#ffd27a', t = 1, o = 0.8, niebla = true }: { p: V3; color?: string; t?: number; o?: number; niebla?: boolean }) {
  return (
    <sprite position={p} scale={[t, t, 1]}>
      <spriteMaterial map={texBrillo()} color={color} opacity={o} transparent depthWrite={false} fog={niebla} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

const Mat = ({ c, r = 0.9 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;
const Nieve = () => <meshStandardMaterial color="#eef2ff" roughness={0.95} />;

/* ─────────────── Madrid ─────────────── */

function Bloque({ s, lat, w, h, f = w, cols, filas, muro, semilla, giro = 0 }: { s: number; lat: number; w: number; h: number; f?: number; cols: number; filas: number; muro: string; semilla: number; giro?: number }) {
  const tex = useMemo(() => fachada(cols, filas, muro, semilla), [cols, filas, muro, semilla]);
  return (
    <group position={punto(s, lat, -0.4)} rotation-y={giro}>
      <mesh position-y={h / 2} castShadow receiveShadow>
        <boxGeometry args={[w, h, f]} />
        <meshStandardMaterial {...tex} emissive="#fff" emissiveIntensity={1.25} roughness={0.7} />
      </mesh>
      {/* cornisa y nieve en la azotea */}
      <mesh position-y={h + 0.06} castShadow>
        <boxGeometry args={[w + 0.25, 0.3, f + 0.25]} />
        <Mat c="#5b4d86" />
      </mesh>
      <mesh position-y={h + 0.28}>
        <boxGeometry args={[w + 0.1, 0.18, f + 0.1]} />
        <Nieve />
      </mesh>
    </group>
  );
}

function Madrid() {
  return (
    <group>
      {[[20, -17, 21, 0.2], [27, -12.5, 26, -0.1], [33, -20, 23, 0.4], [39, -14, 29, 0.1]].map(([s, lat, h, g], i) => (
        <group key={i}>
          <Bloque s={s} lat={lat} w={3.8} h={h} cols={5} filas={Math.round(h * 0.9)} semilla={i + 1} muro={['#4c4280', '#5a4274', '#443c78', '#53478a'][i]} giro={g} />
          {/* baliza roja */}
          <mesh position={punto(s, lat, h + 0.5)}>
            <sphereGeometry args={[0.13, 8, 6]} />
            <meshBasicMaterial color={encendido('#ff4a4a', 3)} />
          </mesh>
        </group>
      ))}
      {[[-5, 12, 7, 0.1], [4, 14.5, 9, -0.1], [13, 12.5, 6, 0.15], [-3, -11, 7, 0], [8, -12.5, 5, 0.2]].map(([s, lat, h, g], i) => (
        <Bloque key={i} s={s} lat={lat} w={5.8} h={h} f={5} cols={5} filas={h - 1} semilla={i + 9} muro={['#7a4a5c', '#5d4a80', '#8a5a56', '#6a4a72', '#7a5668'][i]} giro={g} />
      ))}
    </group>
  );
}

/* ─────────────── Casas ─────────────── */

function Casa({ s, lat, i, giro }: { s: number; lat: number; i: number; giro?: number }) {
  const muro = ['#a4606a', '#7d64a0', '#b87a56', '#6a76ae', '#c08a6a'][i % 5];
  const w = 3.4;
  const fondo = 3 + azar(i) * 0.8;
  const alto = 2.5 + azar(i + 2) * 0.7;
  const cumbre = 1.75;
  const [frente, lateral, hastial] = useMemo(
    () => [fachada(3, 2, muro, i + 3, { encendidas: 0.8, casa: true }), fachada(3, 2, muro, i + 30, { encendidas: 0.65, casa: true }), geoHastial(w, alto, cumbre, fondo)],
    [muro, i, alto, fondo],
  );
  const faldon = Math.hypot(w / 2, cumbre) + 0.42;
  const pend = Math.atan2(cumbre, w / 2);
  return (
    // la fachada mira a la carretera
    <group position={punto(s, lat, -0.25)} rotation-y={giro ?? (lat > 0 ? -0.6 : 0.6) + (azar(i + 5) - 0.5) * 0.5}>
      <mesh position-y={alto / 2} castShadow receiveShadow>
        <boxGeometry args={[w, alto, fondo]} />
        {[lateral, lateral, null, null, frente, lateral].map((t, k) =>
          t ? <meshStandardMaterial key={k} attach={`material-${k}`} {...t} emissive="#fff" emissiveIntensity={1.3} roughness={0.9} /> : <meshStandardMaterial key={k} attach={`material-${k}`} color={muro} />,
        )}
      </mesh>
      <mesh geometry={hastial} castShadow>
        <Mat c={muro} />
      </mesh>
      {/* tejado: teja oscura con una capa gruesa de nieve */}
      {[-1, 1].map((k) => (
        <group key={k} position={[(k * w) / 4 + k * 0.1, alto + cumbre / 2 - 0.02, 0]} rotation-z={-k * pend}>
          <mesh castShadow>
            <boxGeometry args={[faldon, 0.12, fondo + 0.7]} />
            <Mat c="#54375a" />
          </mesh>
          <RoundedBox args={[faldon + 0.06, 0.24, fondo + 0.6]} radius={0.11} smoothness={3} position-y={0.15} castShadow>
            <Nieve />
          </RoundedBox>
        </group>
      ))}
      <group position={[0.85, alto + 1.35, -0.5]}>
        <mesh castShadow>
          <boxGeometry args={[0.44, 1.3, 0.44]} />
          <Mat c="#7c4c56" />
        </mesh>
        <RoundedBox args={[0.6, 0.18, 0.6]} radius={0.08} position-y={0.7}>
          <Nieve />
        </RoundedBox>
        {[0, 1, 2].map((k) => (
          <sprite key={k} position={[k * 0.22, 1.2 + k * 0.55, 0]} scale={[0.7 + k * 0.5, 0.7 + k * 0.5, 1]}>
            <spriteMaterial map={texBrillo()} color="#e6defa" transparent opacity={0.3 - k * 0.07} depthWrite={false} />
          </sprite>
        ))}
      </group>
      {/* puerta con luz encima */}
      <RoundedBox args={[0.72, 1.35, 0.1]} radius={0.04} position={[0, 0.72, fondo / 2 + 0.03]}>
        <Mat c={['#2f6b5b', '#8c2f45', '#34406e'][i % 3]} r={0.6} />
      </RoundedBox>
      <mesh position={[0, 1.58, fondo / 2 + 0.12]}>
        <sphereGeometry args={[0.07, 8, 6]} />
        <meshBasicMaterial color={encendido('#ffc873', 3)} />
      </mesh>
    </group>
  );
}

const Alcobendas = () => (
  <>
    {[[TRAMO + 5, -9], [TRAMO + 13, -8], [TRAMO + 18, -13.5], [TRAMO + 2, 10], [TRAMO + 14, 8.5], [TRAMO - 6, 9.5]].map(([s, lat], i) => (
      <Casa key={i} s={s} lat={lat} i={i} />
    ))}
  </>
);

/* ─────────────── Somosierra ─────────────── */

function Somosierra() {
  const montes = useMemo(
    () => ([[2, -36, 24, 21], [22, -48, 34, 28], [36, -30, 17, 15], [-4, 38, 27, 23], [19, 33, 19, 17], [38, 50, 34, 29]] as const).map(([ds, lat, h, r], i) => ({ ds, lat, geo: geoMontana(r, h, i + 1) })),
    [],
  );
  return (
    <>
      {montes.map(({ ds, lat, geo }, i) => {
        const [x, y, z] = punto(TRAMO * 2 + ds, lat);
        return (
          <mesh key={i} geometry={geo} position={[x, Math.min(y, 5) - 5, z]}>
            <meshStandardMaterial vertexColors flatShading roughness={1} />
          </mesh>
        );
      })}
    </>
  );
}

/* ─────────────── Aranda: guirnaldas en zigzag y viñas nevadas ─────────────── */

const tonos = ['#ffc56b', '#ffc56b', '#ff7d8f', '#ffc56b', '#7fd9b4', '#ffc56b', '#9db8ff'];

function Aranda() {
  const base = TRAMO * 3;
  const { postes, bombillas, cables } = useMemo(() => {
    const p = [-11, -7, -2, 1.5, 11, 14.5, 21].map((ds, i) => {
      const [x, y, z] = punto(base + ds, (i % 2 ? 1 : -1) * 3.2);
      return new THREE.Vector3(x, y + 3.9 + azar(i + 3) * 0.7, z);
    });
    const luces: { p: THREE.Vector3; c: string }[] = [];
    const hilos = p.slice(1).map((b, i) => {
      const a = p[i];
      const medio = a.clone().lerp(b, 0.5);
      medio.y -= 1.5;
      const c = new THREE.QuadraticBezierCurve3(a, medio, b);
      for (let k = 1; k < 14; k++) luces.push({ p: c.getPoint(k / 14).setY(c.getPoint(k / 14).y - 0.1), c: tonos[(k + i) % tonos.length] });
      return new THREE.TubeGeometry(c, 20, 0.014, 4);
    });
    return { postes: p, bombillas: luces, cables: hilos };
  }, [base]);
  const cepa = useMemo(() => new THREE.IcosahedronGeometry(0.42, 1), []);
  return (
    <group>
      {postes.map((p, i) => (
        <mesh key={i} position={[p.x, p.y - 2.3, p.z]} castShadow>
          <cylinderGeometry args={[0.045, 0.07, 4.7, 8]} />
          <Mat c="#5a4060" />
        </mesh>
      ))}
      {cables.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color="#241a38" />
        </mesh>
      ))}
      {bombillas.map(({ p, c }, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color={encendido(c, 2.6)} />
        </mesh>
      ))}
      {Array.from({ length: 56 }, (_, i) => {
        const lado = i % 5 < 3 ? 1 : -1;
        const fila = Math.floor(i / 5) % 4;
        const s = base - 5 + Math.floor(i / 10) * 4 + (i % 5) * 1.3 + fila * 0.4;
        return (
          <group key={i} position={punto(s, lado * (6.6 + fila * 2.3), 0)}>
            <mesh position-y={0.35} rotation-z={(azar(i) - 0.5) * 0.5} castShadow>
              <cylinderGeometry args={[0.05, 0.09, 0.8, 6]} />
              <Mat c="#5a3b40" />
            </mesh>
            <mesh geometry={cepa} position-y={0.85} scale={[1.2, 0.62, 0.9]} rotation-y={i} castShadow>
              <meshStandardMaterial color={i % 3 ? '#586f58' : '#7a4560'} flatShading roughness={1} />
            </mesh>
            <mesh geometry={cepa} position-y={1.02} scale={[1, 0.4, 0.76]} rotation-y={i}>
              <Nieve />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ─────────────── Lerma: el palacio ducal ─────────────── */

function Lerma() {
  const [largo, corto, torre] = useMemo(
    () => [fachada(11, 3, '#c79a80', 4, { encendidas: 0.75, casa: true }), fachada(5, 3, '#c79a80', 6, { encendidas: 0.6, casa: true }), fachada(2, 5, '#b98a78', 7, { encendidas: 0.7, casa: true })],
    [],
  );
  const luz = { emissive: '#fff', emissiveIntensity: 1.25, roughness: 0.9 };
  return (
    <group position={punto(TRAMO * 4 + 19, -14, -0.3)} rotation-y={0.55}>
      <mesh position-y={2.6} castShadow receiveShadow>
        <boxGeometry args={[13, 5.2, 6]} />
        {[corto, corto, null, null, largo, largo].map((t, k) => (t ? <meshStandardMaterial key={k} attach={`material-${k}`} {...t} {...luz} /> : <meshStandardMaterial key={k} attach={`material-${k}`} color="#c79a80" />))}
      </mesh>
      {/* tejado de pizarra con nieve */}
      <mesh position-y={5.95} rotation-y={Math.PI / 4} scale={[1.55, 1, 0.72]} castShadow>
        <cylinderGeometry args={[4.3, 6.05, 1.5, 4]} />
        <meshStandardMaterial color="#e4e9fb" flatShading roughness={0.95} />
      </mesh>
      <mesh position-y={5.22}>
        <boxGeometry args={[13.5, 0.2, 6.5]} />
        <Mat c="#ead0b4" />
      </mesh>
      {[-7, 7].map((x) => (
        <group key={x} position={[x, 0, 1.7]}>
          <mesh position-y={3.8} castShadow receiveShadow>
            <boxGeometry args={[2.6, 7.6, 2.6]} />
            <meshStandardMaterial {...torre} {...luz} />
          </mesh>
          <mesh position-y={7.65}>
            <boxGeometry args={[2.95, 0.22, 2.95]} />
            <Mat c="#ead0b4" />
          </mesh>
          {/* chapitel de pizarra */}
          <mesh position-y={8.5} rotation-y={Math.PI / 4} castShadow>
            <cylinderGeometry args={[0.75, 1.95, 1.5, 4]} />
            <meshStandardMaterial color="#565089" flatShading roughness={0.6} />
          </mesh>
          <mesh position-y={10.5} rotation-y={Math.PI / 4} castShadow>
            <coneGeometry args={[0.72, 2.6, 4]} />
            <meshStandardMaterial color="#656099" flatShading roughness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.25, 3.04]}>
        <planeGeometry args={[1.5, 2.4]} />
        <meshBasicMaterial color={encendido('#ffc06a', 1.3)} />
      </mesh>
      <Luz p={[0, 1.4, 4]} t={5} o={0.4} />
    </group>
  );
}

/* ─────────────── Burgos ─────────────── */

function Pinaculo({ p, h = 2.2, r = 0.3 }: { p: V3; h?: number; r?: number }) {
  return (
    <group position={p}>
      <mesh position-y={h * 0.2}>
        <boxGeometry args={[r * 1.5, h * 0.4, r * 1.5]} />
        <meshStandardMaterial color="#f0d7ac" emissive="#9a6232" emissiveIntensity={0.5} />
      </mesh>
      <mesh position-y={h * 0.72}>
        <coneGeometry args={[r, h * 0.7, 6]} />
        <meshStandardMaterial color="#f9e6c2" emissive="#a86d38" emissiveIntensity={0.5} flatShading />
      </mesh>
    </group>
  );
}

function Catedral() {
  const [torre, aguja, frente] = useMemo(() => [torreGotica(), agujaGotica(), portada()], []);
  const foco = { emissive: '#a8652e', roughness: 0.9 };
  return (
    <group position={punto(FIN + 36, 0, -0.1)}>
      <Luz p={[0, 8, -9]} t={46} o={0.3} />
      {/* cimborrio, detrás y algo a la derecha */}
      <group position={[1.6, 0, -9]}>
        <mesh position-y={6}>
          <cylinderGeometry args={[2.6, 2.6, 12, 8]} />
          <meshStandardMaterial map={torre} emissiveMap={torre} {...foco} emissiveIntensity={0.6} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <Pinaculo key={i} p={[Math.cos((i * Math.PI) / 4) * 2.5, 11.8, Math.sin((i * Math.PI) / 4) * 2.5]} h={3.6} r={0.34} />
        ))}
      </group>
      {/* nave */}
      <mesh position={[0, 3.6, -6]}>
        <boxGeometry args={[7, 7.2, 10]} />
        <meshStandardMaterial color="#d9b98e" {...foco} emissiveIntensity={0.35} />
      </mesh>
      <mesh position-y={4.2}>
        <boxGeometry args={[5.2, 8.4, 4.4]} />
        <meshStandardMaterial map={frente.map} emissiveMap={frente.emissiveMap} emissive="#fff" emissiveIntensity={1.5} roughness={0.9} />
      </mesh>
      {/* baño de luz desde el suelo */}
      <pointLight position={[0, 1.5, 7]} color="#ffb765" intensity={90} distance={26} decay={1.7} />
      {[-2, -1, 0, 1, 2].map((x) => (
        <Pinaculo key={x} p={[x, 8.4, 2]} h={x === 0 ? 2 : 1.3} r={0.2} />
      ))}
      {[-4.2, 4.2].map((x) => (
        <group key={x} position-x={x}>
          <mesh position-y={5.2}>
            <boxGeometry args={[3.2, 10.4, 4]} />
            <meshStandardMaterial map={torre} emissiveMap={torre} {...foco} emissiveIntensity={0.55} />
          </mesh>
          {[-1.6, 1.6].map((d) => (
            <mesh key={d} position={[d, 4.6, 2.05]}>
              <boxGeometry args={[0.5, 9.2, 0.6]} />
              <meshStandardMaterial color="#f0d7ac" {...foco} emissiveIntensity={0.45} />
            </mesh>
          ))}
          <mesh position-y={10.5}>
            <boxGeometry args={[3.6, 0.35, 4.4]} />
            <meshStandardMaterial color="#fbe9c6" {...foco} emissiveIntensity={0.5} />
          </mesh>
          {[[-1.5, 1.8], [1.5, 1.8], [-1.5, -1.8], [1.5, -1.8]].map(([a, b]) => (
            <Pinaculo key={`${a}${b}`} p={[a, 10.6, b]} h={3} r={0.32} />
          ))}
          {/* aguja calada con sus cardinas */}
          <mesh position-y={15.2}>
            <coneGeometry args={[1.55, 9.2, 8]} />
            <meshStandardMaterial map={aguja} emissiveMap={aguja} emissive="#b97236" emissiveIntensity={0.75} flatShading />
          </mesh>
          {Array.from({ length: 32 }, (_, i) => {
            const f = Math.floor(i / 8);
            const a = ((i % 8) * Math.PI) / 4;
            const r = 1.55 * (1 - (f + 0.6) / 5) + 0.05;
            return (
              <mesh key={i} position={[Math.sin(a) * r, 10.6 + ((f + 0.6) / 5) * 9.2, Math.cos(a) * r]}>
                <octahedronGeometry args={[0.15]} />
                <meshStandardMaterial color="#fff0d0" {...foco} emissiveIntensity={0.7} />
              </mesh>
            );
          })}
          <mesh position-y={19.95}>
            <octahedronGeometry args={[0.24]} />
            <meshBasicMaterial color={encendido('#ffd08a', 1.8)} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Árbol de Navidad de la plaza. */
function Abeto({ s, lat }: { s: number; lat: number }) {
  const geo = useMemo(() => geoPino(0.12), []);
  return (
    <group position={punto(s, lat, -0.1)}>
      <mesh geometry={geo} scale={[2.1, 1.9, 2.1]} castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </mesh>
      {Array.from({ length: 64 }, (_, i) => {
        const t = i / 64;
        const r = 2.25 * (1 - t) + 0.1;
        return (
          <mesh key={i} position={[Math.cos(i * 0.72) * r, 1.3 + t * 5.1, Math.sin(i * 0.72) * r]}>
            <sphereGeometry args={[i % 4 ? 0.055 : 0.11, 8, 6]} />
            <meshBasicMaterial color={encendido(i % 4 ? '#ffc873' : '#ff6a78', i % 4 ? 2.6 : 1.4)} />
          </mesh>
        );
      })}
      <mesh position-y={6.75}>
        <octahedronGeometry args={[0.34]} />
        <meshBasicMaterial color={encendido('#ffdf9a', 2.6)} />
      </mesh>
      <Luz p={[0, 3.6, 0.5]} t={9} o={0.25} />
    </group>
  );
}

const Burgos = () => (
  <>
    <Catedral />
    <Abeto s={FIN + 20} lat={7} />
    {[[15, -10], [25, -15], [29, 15], [9, 12]].map(([ds, lat], i) => (
      <Casa key={i} s={FIN + ds} lat={lat} i={i + 20} />
    ))}
  </>
);

/* ─────────────── Cartel y foto de cada parada ─────────────── */

function Cartel({ s, nombre }: { s: number; nombre: string }) {
  const tex = useMemo(() => cartel(nombre), [nombre]);
  return (
    <group position={punto(s + 8, 3.9)} rotation-y={-0.22}>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 1, -0.07]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.4, 10]} />
          <meshStandardMaterial color="#b9bbd0" roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.1, -0.02]} castShadow>
        <boxGeometry args={[2.72, 0.78, 0.05]} />
        <Mat c="#c9cbdc" />
      </mesh>
      <mesh position={[0, 2.1, 0.01]}>
        <planeGeometry args={[2.7, 0.76]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#fff" emissiveIntensity={0.45} roughness={0.6} />
      </mesh>
      <RoundedBox args={[2.8, 0.15, 0.2]} radius={0.07} position={[0, 2.53, 0]}>
        <Nieve />
      </RoundedBox>
    </group>
  );
}

/** La primera foto de la parada, en un marco de madera con bombillas al borde de la carretera. */
function Marco({ s, src }: { s: number; src: string }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let vivo = true;
    new THREE.TextureLoader().load(src, (t) => {
      if (!vivo) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      setTex(t);
    });
    return () => {
      vivo = false;
    };
  }, [src]);
  if (!tex) return null;
  const img = tex.image as HTMLImageElement;
  const k = 2.5 / Math.max(img.width, img.height);
  const [w, h] = [img.width * k, img.height * k];
  return (
    <group position={punto(s + 7.5, -4.1)} rotation-y={0.24}>
      {[-w * 0.32, w * 0.32].map((x) => (
        <mesh key={x} position={[x, 0.5, -0.12]} castShadow>
          <boxGeometry args={[0.1, 1.7, 0.08]} />
          <Mat c="#7a5140" />
        </mesh>
      ))}
      <group position-y={1.15 + h / 2}>
        <RoundedBox args={[w + 0.42, h + 0.42, 0.12]} radius={0.04} position-z={-0.09} castShadow>
          <Mat c="#a87048" r={0.7} />
        </RoundedBox>
        <mesh position-z={-0.02}>
          <planeGeometry args={[w + 0.2, h + 0.2]} />
          <Mat c="#fff8ec" />
        </mesh>
        <mesh>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} />
        </mesh>
        <RoundedBox args={[w + 0.5, 0.16, 0.24]} radius={0.075} position={[0, h / 2 + 0.26, -0.08]}>
          <Nieve />
        </RoundedBox>
        {/* bombillas colgando del marco */}
        {Array.from({ length: 9 }, (_, i) => {
          const t = i / 8;
          return (
            <mesh key={i} position={[(t - 0.5) * (w + 0.3), h / 2 + 0.14 - Math.sin(t * Math.PI) * 0.22, 0.05]}>
              <sphereGeometry args={[0.035, 8, 6]} />
              <meshBasicMaterial color={encendido('#ffc873', 2.8)} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/* ─────────────── Farolas y pinos a lo largo del camino ─────────────── */

/** Dos por tramo, lejos de los carteles y las fotos. */
export const farolas = Array.from({ length: 11 }, (_, i) => {
  const s = Math.floor(i / 2) * TRAMO + (i % 2 ? 22 : 13);
  const lado = i % 2 ? 1 : -1;
  return { s, lado, foco: punto(s, lado * 2.6, 3.25) };
});

function Farolas() {
  return (
    <>
      {farolas.map(({ s, lado }) => (
        <group key={s} position={punto(s, lado * 3.15)} rotation-y={rumbo(s)}>
          <mesh position-y={0.2} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 0.6, 10]} />
            <Mat c="#2d2748" r={0.5} />
          </mesh>
          <mesh position-y={1.9} castShadow>
            <cylinderGeometry args={[0.045, 0.065, 3.4, 10]} />
            <Mat c="#2d2748" r={0.5} />
          </mesh>
          {/* brazo curvo con el farol colgando */}
          <mesh position={[-lado * 0.28, 3.6, 0]} rotation-z={0}>
            <torusGeometry args={[0.28, 0.032, 8, 18, Math.PI]} />
            <Mat c="#2d2748" r={0.5} />
          </mesh>
          <group position={[-lado * 0.56, 3.32, 0]}>
            <mesh position-y={0.2}>
              <coneGeometry args={[0.2, 0.18, 6]} />
              <Mat c="#2d2748" r={0.5} />
            </mesh>
            <mesh position-y={0.27} scale={[1, 0.4, 1]}>
              <sphereGeometry args={[0.17, 12, 8]} />
              <Nieve />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.14, 0.09, 0.26, 6]} />
              <meshBasicMaterial color={encendido('#ffca7a', 2.4)} />
            </mesh>
            <Luz p={[0, 0, 0]} t={2.6} o={0.35} />
          </group>
        </group>
      ))}
    </>
  );
}

function Pinos() {
  const malla = useMemo(() => {
    const sitios: { s: number; lat: number; k: number }[] = [];
    for (let i = 0; sitios.length < 210 && i < 900; i++) {
      const s = -14 + azar(i * 3 + 1) * (FIN + 60);
      const lat = (azar(i * 3 + 2) < 0.5 ? -1 : 1) * (5.4 + azar(i * 3 + 3) ** 1.6 * 36);
      // más bosque en la sierra; claros donde hay edificios
      const parada = Math.round(s / TRAMO);
      const cerca = s - parada * TRAMO;
      const edificios = parada !== 2 && cerca > -8 && Math.abs(lat) < 22;
      if (edificios || s > FIN - 4) continue;
      sitios.push({ s, lat, k: 0.65 + azar(i + 50) * 0.95 });
    }
    const m = new THREE.Object3D();
    const inst = new THREE.InstancedMesh(geoPino(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), sitios.length);
    const tono = new THREE.Color();
    sitios.forEach(({ s, lat, k }, i) => {
      const [x, , z] = punto(s, lat);
      m.position.set(x, altura(s, lat) - 0.15, z);
      m.rotation.set((azar(i + 1) - 0.5) * 0.08, azar(i) * 6, (azar(i + 2) - 0.5) * 0.08);
      m.scale.set(k * (0.85 + azar(i + 8) * 0.3), k * (0.95 + azar(i + 9) * 0.4), k * (0.85 + azar(i + 8) * 0.3));
      m.updateMatrix();
      inst.setMatrixAt(i, m.matrix);
      inst.setColorAt(i, tono.setHSL(0.6, 0.15, 0.78 + azar(i + 12) * 0.22));
    });
    inst.castShadow = true;
    inst.frustumCulled = false;
    return inst;
  }, []);
  return <primitive object={malla} />;
}

export function Lugares() {
  return (
    <>
      <Pinos />
      <Farolas />
      <Madrid />
      <Alcobendas />
      <Somosierra />
      <Aranda />
      <Lerma />
      <Burgos />
      {paradas.map((p, i) => (
        <group key={p.lugar}>
          <Cartel s={i * TRAMO} nombre={p.lugar} />
          {p.fotos?.[0] && <Marco s={i * TRAMO} src={p.fotos[0]} />}
        </group>
      ))}
    </>
  );
}
