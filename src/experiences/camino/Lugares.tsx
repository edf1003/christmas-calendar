import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { paradas } from '../../content/viaje';
import { azar } from '../cielo';
import { brillo, cartel, fachada } from './texturas';
import { FIN, TRAMO, altura, punto, rumbo } from './terreno';

type V3 = [number, number, number];
const colores = ['#ff6b81', '#ffd27a', '#7ee0b0', '#8fb8ff', '#f7a8d8'];

let _brillo: THREE.Texture | null = null;
export const texBrillo = () => (_brillo ??= brillo());

export function Luz({ p, color = '#ffd27a', t = 1, o = 0.8 }: { p: V3; color?: string; t?: number; o?: number }) {
  return (
    <sprite position={p} scale={[t, t, 1]}>
      <spriteMaterial map={texBrillo()} color={color} opacity={o} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
}

/** Caja con ventanas encendidas; se apoya en el suelo. */
function Bloque({ s, lat, w, h, f = w, cols, filas, muro = '#3c3160', semilla = 1, giro = 0 }: { s: number; lat: number; w: number; h: number; f?: number; cols: number; filas: number; muro?: string; semilla?: number; giro?: number }) {
  const tex = useMemo(() => fachada(cols, filas, muro, semilla), [cols, filas, muro, semilla]);
  return (
    <mesh position={punto(s, lat, h / 2 - 0.4)} rotation-y={giro}>
      <boxGeometry args={[w, h, f]} />
      <meshBasicMaterial map={tex} />
    </mesh>
  );
}

/* ─────────────── Madrid: las cuatro torres y edificios ─────────────── */
function Madrid() {
  return (
    <group>
      {[[20, -17, 20], [26, -12, 25], [31, -19, 22], [36, -13, 27]].map(([s, lat, h], i) => (
        <Bloque key={i} s={s} lat={lat} w={3.6} h={h} cols={4} filas={Math.round(h)} semilla={i + 1} muro={['#41366a', '#4b3560', '#38305e', '#46396f'][i]} giro={0.3 * i} />
      ))}
      {[[-4, 11, 6], [4, 13, 8], [11, 11, 5], [19, 14, 9], [-2, -11, 7], [7, -12, 5]].map(([s, lat, h], i) => (
        <Bloque key={i} s={s} lat={lat} w={5.5} h={h} f={5} cols={5} filas={h} semilla={i + 9} muro={i % 2 ? '#5a3a5c' : '#4a3764'} />
      ))}
    </group>
  );
}

function Casa({ s, lat, i }: { s: number; lat: number; i: number }) {
  const tex = useMemo(() => fachada(3, 2, ['#8a5560', '#6f5480', '#94684f', '#5f6190'][i % 4], i + 3, 0.8), [i]);
  const alto = 2.4 + azar(i) * 0.9;
  return (
    <group position={punto(s, lat, -0.2)} rotation-y={(azar(i + 5) - 0.5) * 0.7}>
      <mesh position-y={alto / 2}>
        <boxGeometry args={[3.4, alto, 3]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      {/* tejado nevado */}
      <mesh position-y={alto + 0.75} rotation-y={Math.PI / 4} scale={[1, 1, 0.92]}>
        <coneGeometry args={[2.75, 1.6, 4]} />
        <meshLambertMaterial color="#eef2fc" flatShading />
      </mesh>
      <mesh position={[0.9, alto + 1, 0.3]}>
        <boxGeometry args={[0.4, 1.2, 0.4]} />
        <meshLambertMaterial color="#6b4452" />
      </mesh>
    </group>
  );
}

function Alcobendas() {
  return (
    <group>
      {[[TRAMO + 4, -9], [TRAMO + 9, -8], [TRAMO + 15, -10], [TRAMO + 3, 9.5], [TRAMO + 10, 8], [TRAMO + 17, 10], [TRAMO - 5, 9]].map(([s, lat], i) => (
        <Casa key={i} s={s} lat={lat} i={i} />
      ))}
    </group>
  );
}

/* ─────────────── Somosierra: picos nevados ─────────────── */
function Somosierra() {
  return (
    <group>
      {[[4, -30, 20, 15], [20, -38, 27, 18], [30, -24, 15, 11], [2, 31, 22, 16], [18, 28, 17, 12], [32, 40, 26, 18]].map(([ds, lat, h, r], i) => {
        const [x, y, z] = punto(TRAMO * 2 + ds, lat);
        return (
          <group key={i} position={[x, Math.min(y, 6) - 5, z]} rotation-y={i * 1.3}>
            <mesh position-y={h / 2}>
              <coneGeometry args={[r, h, 7]} />
              <meshLambertMaterial color="#5a5088" flatShading />
            </mesh>
            <mesh position-y={h * 0.8 + 0.05}>
              <coneGeometry args={[r * 0.42, h * 0.42, 7]} />
              <meshLambertMaterial color="#f4f7ff" flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ─────────────── Aranda: arcos de luces sobre la carretera y viñas ─────────────── */
function Aranda() {
  const base = TRAMO * 3;
  return (
    <group>
      {[-9, -3, 3, 9, 15].map((ds, k) => {
        const s = base + ds;
        return (
          <group key={ds} position={punto(s, 0)} rotation-y={rumbo(s)}>
            {Array.from({ length: 15 }, (_, i) => {
              const a = (i / 14) * Math.PI;
              const p: V3 = [Math.cos(a) * 3.5, Math.sin(a) * 4.6, 0];
              return (
                <group key={i}>
                  <mesh position={p}>
                    <sphereGeometry args={[0.1, 6, 5]} />
                    <meshBasicMaterial color={colores[(i + k) % 5]} />
                  </mesh>
                  <Luz p={p} color={colores[(i + k) % 5]} t={1.1} o={0.6} />
                </group>
              );
            })}
          </group>
        );
      })}
      {Array.from({ length: 48 }, (_, i) => {
        const lado = i % 2 ? 1 : -1;
        const fila = Math.floor(i / 2) % 4;
        const s = base - 4 + Math.floor(i / 8) * 3.6;
        return (
          <mesh key={i} position={punto(s, lado * (7 + fila * 2.4), 0.45)}>
            <icosahedronGeometry args={[0.55, 0]} />
            <meshLambertMaterial color={i % 3 ? '#5d7f62' : '#7d4a63'} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

/* ─────────────── Lerma: el palacio ducal ─────────────── */
function Lerma() {
  const s = TRAMO * 4 + 17;
  const tex = useMemo(() => fachada(11, 3, '#b98a78', 4, 0.75), []);
  const torre = useMemo(() => fachada(2, 5, '#a87a72', 7, 0.7), []);
  return (
    <group position={punto(s, -13, -0.3)} rotation-y={0.5}>
      <mesh position-y={2.6}>
        <boxGeometry args={[13, 5.2, 6]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <mesh position-y={5.6}>
        <boxGeometry args={[13.3, 0.9, 6.3]} />
        <meshLambertMaterial color="#eef2fc" />
      </mesh>
      {[-7, 7].map((x) => (
        <group key={x} position={[x, 0, 1.6]}>
          <mesh position-y={3.7}>
            <boxGeometry args={[2.4, 7.4, 2.4]} />
            <meshBasicMaterial map={torre} />
          </mesh>
          <mesh position-y={9} rotation-y={Math.PI / 4}>
            <coneGeometry args={[1.9, 3.4, 4]} />
            <meshLambertMaterial color="#4d4580" flatShading />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.2, 3.05]}>
        <planeGeometry args={[1.8, 2.4]} />
        <meshBasicMaterial color="#ffe3a3" />
      </mesh>
      <Luz p={[0, 1.6, 4]} t={6} o={0.5} />
    </group>
  );
}

/* ─────────────── Burgos: la catedral al final del camino ─────────────── */
function Burgos() {
  const s = FIN + 36;
  const piedra = '#f0d3a4';
  return (
    <group>
      <group position={punto(s, 0, -0.1)}>
        <Luz p={[0, 7, -5]} t={38} o={0.35} />
        <mesh position-y={3.6}>
          <boxGeometry args={[5, 7.2, 5]} />
          <meshLambertMaterial color={piedra} emissive="#8a5a30" emissiveIntensity={0.55} />
        </mesh>
        <mesh position={[0, 7.9, 0]} rotation-y={Math.PI / 4}>
          <coneGeometry args={[3.5, 1.8, 4]} />
          <meshLambertMaterial color="#eef2fc" flatShading />
        </mesh>
        {[-4, 4].map((x) => (
          <group key={x} position-x={x}>
            <mesh position-y={5}>
              <boxGeometry args={[3, 10, 4]} />
              <meshLambertMaterial color={piedra} emissive="#8a5a30" emissiveIntensity={0.5} />
            </mesh>
            <mesh position-y={14}>
              <coneGeometry args={[1.7, 8, 8]} />
              <meshLambertMaterial color="#f7dfb6" emissive="#a06a38" emissiveIntensity={0.5} flatShading />
            </mesh>
            {[-1.35, 1.35].map((d) => (
              <mesh key={d} position={[d, 11, 1.7]}>
                <coneGeometry args={[0.32, 2.4, 5]} />
                <meshLambertMaterial color="#f7dfb6" emissive="#a06a38" emissiveIntensity={0.5} />
              </mesh>
            ))}
            {[3.2, 6.6].map((y) => (
              <mesh key={y} position={[0, y, 2.02]}>
                <planeGeometry args={[0.9, 2]} />
                <meshBasicMaterial color="#7a3b4c" />
              </mesh>
            ))}
            <Luz p={[x > 0 ? 0.2 : -0.2, 18.2, 0]} t={1.6} />
          </group>
        ))}
        {/* rosetón y puerta */}
        <mesh position={[0, 5.2, 2.55]}>
          <circleGeometry args={[1.25, 24]} />
          <meshBasicMaterial color="#ffd27a" />
        </mesh>
        <mesh position={[0, 5.2, 2.57]}>
          <ringGeometry args={[1.2, 1.5, 24]} />
          <meshBasicMaterial color="#7a3b4c" />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 5.2, 2.58]} rotation-z={(i * Math.PI) / 4}>
            <planeGeometry args={[0.1, 2.5]} />
            <meshBasicMaterial color="#7a3b4c" />
          </mesh>
        ))}
        <mesh position={[0, 1.4, 2.55]}>
          <planeGeometry args={[1.7, 2.8]} />
          <meshBasicMaterial color="#ffe3a3" />
        </mesh>
        <Luz p={[0, 1.8, 3.6]} t={6} o={0.55} />
      </group>
      <Abeto s={FIN + 20} lat={7} />
      {[[15, -10], [25, -14], [28, 14], [8, 11]].map(([ds, lat], i) => (
        <Casa key={i} s={FIN + ds} lat={lat} i={i + 20} />
      ))}
    </group>
  );
}

/** Árbol de Navidad de la plaza. */
function Abeto({ s, lat }: { s: number; lat: number }) {
  return (
    <group position={punto(s, lat)}>
      {[[1.5, 2.2, 3], [3, 1.7, 2.6], [4.4, 1.1, 2.2]].map(([y, r, h], i) => (
        <mesh key={i} position-y={y}>
          <coneGeometry args={[r, h, 9]} />
          <meshLambertMaterial color="#2f7a56" flatShading />
        </mesh>
      ))}
      {Array.from({ length: 20 }, (_, i) => {
        const y = 0.7 + (i / 20) * 4.4;
        const r = 2 * (1 - i / 22);
        const p: V3 = [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r];
        return <Luz key={i} p={p} color={colores[i % 5]} t={0.8} o={1} />;
      })}
      <Luz p={[0, 5.8, 0]} t={2.4} o={1} />
    </group>
  );
}

/* ─────────────── Cartel y foto de cada parada ─────────────── */
function Cartel({ s, nombre }: { s: number; nombre: string }) {
  const tex = useMemo(() => cartel(nombre), [nombre]);
  return (
    <group position={punto(s + 8, 3.3)} rotation-y={-0.18}>
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, 0.9, -0.05]}>
          <cylinderGeometry args={[0.05, 0.05, 1.9, 6]} />
          <meshLambertMaterial color="#a7a9bd" />
        </mesh>
      ))}
      <mesh position-y={2.05}>
        <planeGeometry args={[2.7, 0.76]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
}

/** La primera foto de la parada, enmarcada al borde de la carretera. */
function Marco({ s, src }: { s: number; src: string }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let vivo = true;
    new THREE.TextureLoader().load(src, (t) => {
      if (!vivo) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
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
    <group position={punto(s + 7.5, -3.7)} rotation-y={0.22}>
      <Luz p={[0, 1.9, -0.4]} t={6} o={0.35} />
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 0.4, -0.08]}>
          <cylinderGeometry args={[0.06, 0.06, 1.4, 6]} />
          <meshLambertMaterial color="#8a5f45" />
        </mesh>
      ))}
      <group position-y={0.95 + h / 2}>
        <mesh position-z={-0.03}>
          <boxGeometry args={[w + 0.24, h + 0.24, 0.05]} />
          <meshBasicMaterial color="#fffaf0" />
        </mesh>
        <mesh>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} />
        </mesh>
      </group>
    </group>
  );
}

/* ─────────────── Farolas y pinos a lo largo del camino ─────────────── */
function Farolas() {
  return (
    <>
      {Array.from({ length: 11 }, (_, i) => {
        // dos por tramo, lejos de los carteles y las fotos
        const s = Math.floor(i / 2) * TRAMO + (i % 2 ? 22 : 13);
        const lado = i % 2 ? 1 : -1;
        return (
          <group key={i} position={punto(s, lado * 2.9)}>
            <mesh position-y={1.7}>
              <cylinderGeometry args={[0.05, 0.08, 3.4, 6]} />
              <meshLambertMaterial color="#2a2140" />
            </mesh>
            <mesh position={[-lado * 0.3, 3.4, 0]}>
              <sphereGeometry args={[0.17, 8, 6]} />
              <meshBasicMaterial color="#fff0c4" />
            </mesh>
            <Luz p={[-lado * 0.3, 3.4, 0]} t={3.4} o={0.65} />
            {/* mancha de luz en el asfalto */}
            <mesh position={[-lado * 1.4, 0.03, 0]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[5, 5]} />
              <meshBasicMaterial map={texBrillo()} color="#ffcf80" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function Pinos() {
  const capas = useMemo(() => {
    const sitios: { s: number; lat: number; k: number }[] = [];
    for (let i = 0; sitios.length < 230 && i < 900; i++) {
      const s = -14 + azar(i * 3 + 1) * (FIN + 60);
      const lat = (azar(i * 3 + 2) < 0.5 ? -1 : 1) * (4.8 + azar(i * 3 + 3) ** 1.6 * 34);
      // más bosque en la sierra; claros donde hay edificios
      const parada = Math.round(s / TRAMO);
      const cerca = s - parada * TRAMO;
      const edificios = parada !== 2 && cerca > -8 && Math.abs(lat) < 22;
      if (edificios || s > FIN - 4) continue;
      sitios.push({ s, lat, k: 0.7 + azar(i + 50) * 0.9 });
    }
    const m = new THREE.Object3D();
    return ([
      ['#2f5a55', 0.95, 1.7, 1.15],
      ['#37685f', 0.72, 1.4, 1.95],
      ['#eef3ff', 0.46, 1.05, 2.65],
    ] as const).map(([color, r, h, y]) => {
      const malla = new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshLambertMaterial({ color, flatShading: true }), sitios.length);
      sitios.forEach(({ s, lat, k }, i) => {
        const [x, , z] = punto(s, lat);
        m.position.set(x, altura(s, lat) - 0.2 + y * k, z);
        m.scale.setScalar(k);
        m.updateMatrix();
        malla.setMatrixAt(i, m.matrix);
      });
      malla.frustumCulled = false;
      return malla;
    });
  }, []);
  return (
    <>
      {capas.map((c, i) => (
        <primitive key={i} object={c} />
      ))}
    </>
  );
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
