import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { gancho } from '../../content/prorroga';
import { burst, originOf } from '../../lib/celebrate';
import { rng } from '../../lib/seed';
import { golpe, rebobinar, tic } from '../../lib/sonido';
import { useStored } from '../../lib/storage';
import { Lienzo } from '../camino/Lienzo';

/* ───────── Física: bolas que se apilan (Verlet con correcciones de posición) ───────── */

const ANCHO = 1.28;
const FONDO = 0.72;
/** Tubo de los premios: esquina delantera izquierda. */
const TUBO = { x: -0.72, z: 0.12 };
const ALTO_TUBO = 0.62;

type Forma = 'koala' | 'canguro' | 'capsula' | 'relleno';
type Bola = {
  id: number;
  forma: Forma;
  premio: number;
  r: number;
  p: THREE.Vector3;
  a: THREE.Vector3;
  rot: THREE.Quaternion;
  color: string;
  estado: 'suelta' | 'cogida' | 'tubo' | 'fuera';
};

const eje = new THREE.Vector3();
const giro = new THREE.Quaternion();
const d = new THREE.Vector3();

function paso(bolas: Bola[], punta: THREE.Vector3 | null) {
  const vivas = bolas.filter((b) => b.estado === 'suelta' || b.estado === 'tubo');
  for (const b of vivas) {
    const [vx, vy, vz] = [b.p.x - b.a.x, b.p.y - b.a.y, b.p.z - b.a.z];
    b.a.copy(b.p);
    const quieta = Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 0.0007;
    const f = quieta ? 0 : 0.965;
    b.p.x += vx * f;
    b.p.y += Math.max(-0.09, vy * f - 0.0016);
    b.p.z += vz * f;
  }
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < vivas.length; i++) {
      const b = vivas[i];
      if (b.estado === 'tubo') {
        b.p.x = THREE.MathUtils.clamp(b.p.x, -ANCHO + b.r, Math.max(-ANCHO + b.r, TUBO.x - b.r));
        b.p.z = THREE.MathUtils.clamp(b.p.z, Math.min(TUBO.z + b.r, FONDO - b.r), FONDO - b.r);
        continue;
      }
      for (let j = i + 1; j < vivas.length; j++) {
        const c = vivas[j];
        if (c.estado === 'tubo') continue;
        d.subVectors(c.p, b.p);
        const l = d.length() || 1e-4;
        const m = b.r + c.r - l;
        if (m <= 0) continue;
        d.multiplyScalar((m / l) * 0.5);
        b.p.sub(d);
        c.p.add(d);
      }
      if (punta) {
        d.subVectors(b.p, punta);
        const l = d.length() || 1e-4;
        const m = b.r + 0.1 - l;
        if (m > 0) b.p.addScaledVector(d, (m / l) * 0.25);
      }
      // no entran en el tubo desde el montón
      const [dx, dz] = [TUBO.x + b.r - b.p.x, b.p.z - (TUBO.z - b.r)];
      if (dx > 0 && dz > 0 && b.p.y < ALTO_TUBO + b.r) {
        if (dx < dz) b.p.x += dx;
        else b.p.z -= dz;
      }
      b.p.x = THREE.MathUtils.clamp(b.p.x, -ANCHO + b.r, ANCHO - b.r);
      b.p.z = THREE.MathUtils.clamp(b.p.z, -FONDO + b.r, FONDO - b.r);
      if (b.p.y < b.r) b.p.y = b.r;
    }
  }
  for (const b of vivas) {
    // rozamiento, y ruedan lo que avanzan
    b.a.lerp(b.p, 0.1);
    if (b.forma === 'koala' || b.forma === 'canguro') continue;
    d.subVectors(b.p, b.a);
    eje.set(d.z, 0, -d.x);
    const l = eje.length();
    if (l > 0.0004) b.rot.premultiply(giro.setFromAxisAngle(eje.divideScalar(l), l / b.r));
  }
}

// sin amarillos: el dorado es solo de los premios
const COLORES = ['#d9688a', '#58b3a6', '#7488dd', '#a674d6', '#4f9fce'];

function llenar(ganados: number[]): Bola[] {
  const r = rng(30);
  const bolas: Bola[] = [];
  const nueva = (forma: Forma, premio: number, radio: number, x: number, y: number, z: number) =>
    bolas.push({
      id: bolas.length,
      forma,
      premio,
      r: radio,
      p: new THREE.Vector3(x, y, z),
      a: new THREE.Vector3(x, y, z),
      rot: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)),
      color: forma === 'capsula' ? '#ffcf4d' : COLORES[Math.floor(r() * COLORES.length)],
      estado: 'suelta',
    });
  for (let i = 0; i < 40; i++) nueva('relleno', -1, 0.165, -0.5 + r() * 1.6, 0.2 + i * 0.05, -0.5 + r() * 0.95);
  // los premios caen los últimos, repartidos a lo ancho, y quedan arriba
  const quedan = gancho.premios.map((p, i) => ({ ...p, i })).filter((p) => !ganados.includes(p.i));
  quedan.forEach((p, k) => {
    const x = quedan.length === 1 ? 0.3 : -0.42 + (k / (quedan.length - 1)) * 1.42;
    nueva(p.forma, p.i, p.forma === 'capsula' ? 0.215 : 0.27, x, 2.7 + k * 0.05, k % 2 ? 0.22 : -0.06);
  });
  for (let i = 0; i < 420; i++) paso(bolas, null);
  return bolas;
}

/* ───────── Muñecos ───────── */

const Mat = ({ c, r = 0.85 }: { c: string; r?: number }) => <meshStandardMaterial color={c} roughness={r} />;
const Esfera = ({ p, s, c, r }: { p: [number, number, number]; s: number | [number, number, number]; c: string; r?: number }) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[1, 20, 16]} />
    <Mat c={c} r={r} />
  </mesh>
);
const Ojos = ({ x, y, z, s }: { x: number; y: number; z: number; s: number }) => (
  <>
    {[-1, 1].map((l) => (
      <group key={l}>
        <Esfera p={[l * x, y, z]} s={s} c="#1b1218" r={0.15} />
        <mesh position={[l * x + s * 0.3, y + s * 0.4, z + s * 0.8]}>
          <sphereGeometry args={[s * 0.28, 8, 8]} />
          <meshBasicMaterial color="#fff" />
        </mesh>
      </group>
    ))}
  </>
);

function Koala() {
  return (
    <group scale={0.27}>
      <Esfera p={[0, -0.42, 0]} s={[0.62, 0.6, 0.54]} c="#9aa3b8" />
      <Esfera p={[0, -0.44, 0.2]} s={[0.42, 0.46, 0.4]} c="#e9edf5" />
      <Esfera p={[0, 0.34, 0.06]} s={[0.66, 0.56, 0.54]} c="#a6afc4" />
      {[-1, 1].map((l) => (
        <group key={l}>
          <Esfera p={[l * 0.64, 0.66, 0]} s={[0.33, 0.33, 0.18]} c="#9aa3b8" />
          <Esfera p={[l * 0.64, 0.65, 0.12]} s={[0.21, 0.21, 0.12]} c="#ffd3dc" />
          <Esfera p={[l * 0.52, -0.3, 0.3]} s={[0.19, 0.34, 0.2]} c="#8d96ac" />
          <Esfera p={[l * 0.36, -0.9, 0.34]} s={[0.25, 0.17, 0.3]} c="#8d96ac" />
          <Esfera p={[l * 0.4, 0.2, 0.5]} s={[0.1, 0.06, 0.05]} c="#ffb3c0" />
        </group>
      ))}
      <Esfera p={[0, 0.27, 0.6]} s={[0.15, 0.22, 0.12]} c="#2a2130" r={0.3} />
      <Ojos x={0.28} y={0.42} z={0.53} s={0.075} />
    </group>
  );
}

function Canguro() {
  const cola = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.6, -0.3], [0.3, -0.85, -0.6], [0.75, -0.85, -0.5], [0.95, -0.6, -0.3]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 16, 0.13, 10), []);
  return (
    <group scale={0.27}>
      <mesh geometry={cola} castShadow>
        <Mat c="#c98446" />
      </mesh>
      <Esfera p={[0, -0.4, 0]} s={[0.54, 0.64, 0.5]} c="#d3914f" />
      <Esfera p={[0, -0.42, 0.2]} s={[0.38, 0.5, 0.36]} c="#f7dcb4" />
      {/* bolsa con un corazón asomando */}
      <mesh position={[0, -0.5, 0.42]} rotation-x={0.25}>
        <torusGeometry args={[0.25, 0.05, 8, 24, Math.PI]} />
        <Mat c="#b8743a" />
      </mesh>
      <Esfera p={[-0.07, -0.33, 0.53]} s={0.1} c="#ff5d78" />
      <Esfera p={[0.07, -0.33, 0.53]} s={0.1} c="#ff5d78" />
      <Esfera p={[0, 0.4, 0.08]} s={[0.42, 0.4, 0.42]} c="#d3914f" />
      <Esfera p={[0, 0.27, 0.46]} s={[0.23, 0.19, 0.26]} c="#f0c994" />
      <Esfera p={[0, 0.36, 0.7]} s={[0.1, 0.07, 0.06]} c="#2a2130" r={0.3} />
      {[-1, 1].map((l) => (
        <group key={l}>
          <group position={[l * 0.24, 0.88, 0]} rotation-z={-l * 0.24}>
            <Esfera p={[0, 0.06, 0]} s={[0.13, 0.38, 0.1]} c="#c98446" />
            <Esfera p={[0, 0.06, 0.06]} s={[0.075, 0.27, 0.06]} c="#ffd3c0" />
          </group>
          <Esfera p={[l * 0.4, -0.18, 0.36]} s={[0.1, 0.25, 0.12]} c="#c98446" />
          <Esfera p={[l * 0.34, -0.93, 0.26]} s={[0.17, 0.12, 0.46]} c="#c98446" />
        </group>
      ))}
      <Ojos x={0.2} y={0.5} z={0.42} s={0.065} />
    </group>
  );
}

function Capsula({ r, color, premio }: { r: number; color: string; premio: boolean }) {
  return (
    <group scale={r}>
      <mesh castShadow>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} roughness={0.18} metalness={premio ? 0.35 : 0} emissive={color} emissiveIntensity={premio ? 0.6 : 0.04} />
      </mesh>
      <mesh castShadow rotation-x={Math.PI}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={premio ? '#fff0c4' : '#e9dfe6'} emissive="#ffd98c" emissiveIntensity={premio ? 0.25 : 0} roughness={0.25} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[1, 0.055, 8, 32]} />
        <meshStandardMaterial color={premio ? '#c23a62' : '#efe0d0'} roughness={0.4} />
      </mesh>
    </group>
  );
}

const ESTRELLA = (() => {
  const f = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? 0.45 : 1;
    if (i) f.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else f.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  f.closePath();
  return new THREE.ShapeGeometry(f);
})();

/** Estrella que flota sobre cada premio que queda. Siempre se ve, aunque lo tape otra bola. */
function Senal({ bola }: { bola: Bola }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current!;
    const t = clock.elapsedTime + bola.id;
    m.visible = bola.estado === 'suelta';
    m.position.set(bola.p.x, bola.p.y + bola.r + (bola.forma === 'capsula' ? 0.13 : 0.2) + Math.sin(t * 3) * 0.025, bola.p.z);
    m.rotation.y = Math.sin(t * 1.6) * 0.7;
    m.scale.setScalar(0.062 + Math.sin(t * 3) * 0.006);
  });
  return (
    <mesh ref={ref} geometry={ESTRELLA} renderOrder={5}>
      <meshBasicMaterial color={[2.4, 1.8, 0.7]} toneMapped={false} side={THREE.DoubleSide} depthTest={false} transparent />
    </mesh>
  );
}

/* ───────── Escena ───────── */

type Fase = 'libre' | 'baja' | 'cierra' | 'sube' | 'lleva' | 'suelta' | 'vuelve';
export type Mando = { x: number; bajar: boolean };

const ARRIBA = 2.02;
const DURA: Record<Fase, number> = { libre: Infinity, baja: 1.15, cierra: 0.4, sube: 1.2, lleva: 1.3, suelta: 0.75, vuelve: 0.6 };
const s01 = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

function rotulo() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 176;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const pintar = () => {
    const g = c.getContext('2d')!;
    g.fillStyle = '#7a1f55';
    g.fillRect(0, 0, 1024, 176);
    g.font = '700 96px "DM Sans", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffe9a8';
    g.fillText(gancho.rotulo, 512, 94);
    t.needsUpdate = true;
  };
  pintar();
  document.fonts.load('700 40px "DM Sans"').then(pintar, () => undefined);
  return t;
}

function Mueble() {
  const tex = useMemo(rotulo, []);
  const luces = useRef<THREE.InstancedMesh>(null);
  const N = 26;
  useEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const arriba = i < N / 2;
      const x = -1.3 + ((i % (N / 2)) / (N / 2 - 1)) * 2.6;
      luces.current!.setMatrixAt(i, m.makeTranslation(x, arriba ? 3.04 : 2.55, 0.94));
    }
    luces.current!.instanceMatrix.needsUpdate = true;
    return () => tex.dispose();
  }, [tex]);
  const col = useMemo(() => new THREE.Color(), []);
  useFrame(({ clock }) => {
    const k = Math.floor(clock.elapsedTime * 5);
    for (let i = 0; i < N; i++) luces.current!.setColorAt(i, (i + k) % 3 === 0 ? col.setRGB(3, 2.2, 1) : col.setRGB(0.6, 0.35, 0.2));
    if (luces.current!.instanceColor) luces.current!.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      {/* suelo y paredes de dentro */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ANCHO * 2, FONDO * 2]} />
        <Mat c="#5b2a78" />
      </mesh>
      <mesh position={[0, 1.3, -FONDO]} receiveShadow>
        <planeGeometry args={[ANCHO * 2, 2.6]} />
        <meshStandardMaterial color="#4a3a9a" emissive="#35246e" emissiveIntensity={0.5} roughness={0.9} />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-1.12 + ((i * 0.47) % 2.3), 0.95 + ((i * 0.71) % 1.5), -FONDO + 0.012]} rotation-z={i}>
          <circleGeometry args={[0.04 + (i % 3) * 0.02, 20]} />
          <meshBasicMaterial color="#7a66cf" />
        </mesh>
      ))}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * ANCHO, 1.3, 0]} rotation-y={-l * (Math.PI / 2)}>
          <planeGeometry args={[FONDO * 2, 2.6]} />
          <meshStandardMaterial color="#5a47b0" transparent opacity={0.55} />
        </mesh>
      ))}
      {/* columnas, base y cabecera */}
      {[-1, 1].map((l) => (
        <RoundedBox key={l} args={[0.16, 3.4, 0.2]} radius={0.06} position={[l * (ANCHO + 0.08), 1.1, FONDO + 0.06]} castShadow>
          <Mat c="#d8386f" r={0.4} />
        </RoundedBox>
      ))}
      <RoundedBox args={[2.9, 0.62, 0.3]} radius={0.08} position={[0, -0.32, FONDO + 0.05]}>
        <Mat c="#c42b62" r={0.4} />
      </RoundedBox>
      {/* salida de premios */}
      <mesh position={[-0.98, -0.32, FONDO + 0.21]}>
        <planeGeometry args={[0.52, 0.36]} />
        <meshBasicMaterial color="#1d0a24" />
      </mesh>
      <RoundedBox args={[2.9, 0.44, 0.34]} radius={0.09} position={[0, 2.8, FONDO + 0.02]}>
        <Mat c="#d8386f" r={0.4} />
      </RoundedBox>
      <mesh position={[0, 2.8, FONDO + 0.195]}>
        <planeGeometry args={[2.3, 0.36]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <instancedMesh ref={luces} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* tubo de cristal */}
      <mesh position={[TUBO.x, ALTO_TUBO / 2, (TUBO.z + FONDO) / 2]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[FONDO - TUBO.z, ALTO_TUBO]} />
        <meshStandardMaterial color="#cfe4ff" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[(TUBO.x - ANCHO) / 2, ALTO_TUBO / 2, TUBO.z]}>
        <planeGeometry args={[ANCHO + TUBO.x, ALTO_TUBO]} />
        <meshStandardMaterial color="#cfe4ff" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[(TUBO.x - ANCHO) / 2, 0.006, (TUBO.z + FONDO) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[ANCHO + TUBO.x, FONDO - TUBO.z]} />
        <meshBasicMaterial color="#1d0a24" />
      </mesh>
      {/* reflejos del cristal */}
      {[[-0.55, 0.16], [-0.3, 0.06]].map(([x, w]) => (
        <mesh key={x} position={[x, 1.35, FONDO + 0.05]} rotation-z={-0.42}>
          <planeGeometry args={[w, 3]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.055} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

function Maquina({ bolas, mando, falla, onSale, onEscapa, onLibre }: { bolas: Bola[]; mando: MutableRefObject<Mando>; falla: MutableRefObject<boolean>; onSale: (b: Bola) => void; onEscapa: () => void; onLibre: (v: boolean) => void }) {
  const { camera, size } = useThree();
  const nodos = useRef<(THREE.Group | null)[]>([]);
  const carro = useRef<THREE.Group>(null);
  const cable = useRef<THREE.Mesh>(null);
  const cabeza = useRef<THREE.Group>(null);
  const dedos = useRef<(THREE.Group | null)[]>([]);
  const e = useRef({ fase: 'libre' as Fase, t: 0, x: 0.2, z: 0.1, y: ARRIBA, x0: 0, z0: 0, y1: 1, abre: 1, balanceo: 0, vb: 0, vx: 0, cogida: null as Bola | null, escapa: false, acum: 0 });
  const punta = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = 32;
    const tan = Math.tan(THREE.MathUtils.degToRad(16));
    const dist = Math.max(1.55 / (tan * (size.width / size.height)), 1.95 / tan);
    c.position.set(0, 1.75, dist + 0.7);
    c.lookAt(0, 1.2, 0);
    c.updateProjectionMatrix();
  }, [camera, size]);

  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05);
    const s = e.current;
    s.t += dt;
    const k = s01(s.t / DURA[s.fase]);
    const ir = (f: Fase) => {
      s.fase = f;
      s.t = 0;
      s.x0 = s.x;
      s.z0 = s.z;
      if (f === 'libre') onLibre(true);
    };
    const antes = s.x;

    if (s.fase === 'libre') {
      s.x += (mando.current.x - s.x) * Math.min(1, dt * 9);
      s.z += (0.08 - s.z) * Math.min(1, dt * 4);
      s.abre = 1;
      if (mando.current.bajar) {
        mando.current.bajar = false;
        // el premio más cercano, si está a tiro; si no, la cápsula que haya debajo
        const cerca = (b: Bola) => Math.abs(b.p.x - s.x);
        const sueltas = bolas.filter((b) => b.estado === 'suelta');
        const premio = sueltas.filter((b) => b.premio >= 0 && cerca(b) < 0.4).sort((a, b) => cerca(a) - cerca(b))[0];
        const otra = sueltas.filter((b) => b.premio < 0).sort((a, b) => cerca(a) * 1.6 - a.p.y - (cerca(b) * 1.6 - b.p.y))[0];
        s.cogida = premio ?? otra ?? null;
        s.escapa = !!premio && falla.current;
        s.y1 = s.cogida ? s.cogida.p.y + 0.34 : 0.5;
        onLibre(false);
        rebobinar();
        ir('baja');
      }
    } else if (s.fase === 'baja') {
      if (s.cogida) {
        s.x = THREE.MathUtils.lerp(s.x0, s.cogida.p.x, k);
        s.z = THREE.MathUtils.lerp(s.z0, s.cogida.p.z, k);
        s.y1 = s.cogida.p.y + 0.34;
      }
      s.y = THREE.MathUtils.lerp(ARRIBA, s.y1, k);
      if (s.t >= DURA.baja) {
        tic(-5);
        ir('cierra');
      }
    } else if (s.fase === 'cierra') {
      s.abre = 1 - k;
      if (s.t >= DURA.cierra) {
        if (s.cogida) s.cogida.estado = 'cogida';
        ir('sube');
      }
    } else if (s.fase === 'sube') {
      s.y = THREE.MathUtils.lerp(s.y1, ARRIBA, k);
      if (s.escapa && s.t > 0.8 && s.cogida) {
        // se le resbala a media subida
        s.cogida.estado = 'suelta';
        s.cogida.a.copy(s.cogida.p);
        s.cogida = null;
        s.abre = 0.35;
        falla.current = false;
        onEscapa();
      }
      if (s.t >= DURA.sube) ir(s.cogida ? 'lleva' : 'vuelve');
    } else if (s.fase === 'lleva') {
      s.x = THREE.MathUtils.lerp(s.x0, (TUBO.x - ANCHO) / 2, k);
      s.z = THREE.MathUtils.lerp(s.z0, (TUBO.z + FONDO) / 2, k);
      if (s.t >= DURA.lleva) {
        if (s.cogida) {
          s.cogida.estado = 'tubo';
          s.cogida.a.copy(s.cogida.p);
        }
        tic(2);
        ir('suelta');
      }
    } else if (s.fase === 'suelta') {
      s.abre = Math.min(1, k * 2.5);
      if (s.t >= DURA.suelta) {
        if (s.cogida) {
          s.cogida.estado = 'fuera';
          onSale(s.cogida);
          s.cogida = null;
        }
        mando.current.x = 0.2;
        ir('vuelve');
      }
    } else if (s.fase === 'vuelve') {
      s.y = ARRIBA;
      s.abre = Math.max(s.abre, k);
      if (s.t >= DURA.vuelve) ir('libre');
    }

    // el cable se balancea con los tirones del carro
    const vx = (s.x - antes) / Math.max(dt, 0.001);
    s.vb += (-(vx - s.vx) * 0.55 - s.balanceo * 62 * dt - s.vb * 2.6 * dt);
    s.vx = vx;
    s.balanceo = THREE.MathUtils.clamp(s.balanceo + s.vb * dt, -0.32, 0.32);
    const largo = 2.42 - s.y;
    const hx = s.x + Math.sin(s.balanceo) * largo;
    const hy = 2.42 - Math.cos(s.balanceo) * largo;

    carro.current!.position.set(s.x, 2.46, s.z);
    cable.current!.position.set((s.x + hx) / 2, (2.42 + hy) / 2, s.z);
    cable.current!.scale.y = largo;
    cable.current!.rotation.z = s.balanceo;
    cabeza.current!.position.set(hx, hy, s.z);
    cabeza.current!.rotation.z = s.balanceo;
    dedos.current.forEach((g) => g && (g.rotation.x = -0.12 - s.abre * 0.62));
    if (s.cogida?.estado === 'cogida') {
      const b = s.cogida;
      b.p.set(hx + Math.sin(s.balanceo) * 0.34, hy - 0.34, s.z);
      b.a.copy(b.p);
    }

    // física a paso fijo: igual a 60 que a 120 Hz
    punta.set(hx, hy - 0.3, s.z);
    s.acum = Math.min(s.acum + dt, 0.06);
    while (s.acum >= 1 / 120) {
      paso(bolas, s.fase === 'baja' && s.t > 0.8 ? punta : null);
      s.acum -= 1 / 120;
    }
    bolas.forEach((b, i) => {
      const g = nodos.current[i];
      if (!g) return;
      g.visible = b.estado !== 'fuera' && b.p.y > -0.6;
      g.position.copy(b.p);
      if (b.forma === 'koala' || b.forma === 'canguro') g.rotation.set(0, (b.id % 3) * 0.25 - 0.25, b.estado === 'cogida' ? s.balanceo * 1.6 : Math.sin(b.id) * 0.12);
      else g.quaternion.copy(b.rot);
    });
  });

  return (
    <>
      <color attach="background" args={['#1a1038']} />
      <hemisphereLight args={['#ffe9f4', '#5a3a8a', 1.5]} />
      <directionalLight position={[1.6, 4.4, 4]} intensity={2.3} color="#fff3df" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={3} shadow-camera-bottom={-1.5} shadow-normalBias={0.02} />
      <pointLight position={[0, 2.3, 0.3]} intensity={3} distance={4} color="#ffd9a8" />
      <Mueble />
      {bolas.map((b, i) => (
        <group key={b.id} ref={(g) => void (nodos.current[i] = g)}>
          {b.forma === 'koala' ? <Koala /> : b.forma === 'canguro' ? <Canguro /> : <Capsula r={b.r} color={b.color} premio={b.forma === 'capsula'} />}
        </group>
      ))}
      {bolas.map((b) => b.premio >= 0 && <Senal key={`s${b.id}`} bola={b} />)}
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[ANCHO * 2, 0.05, 0.08]} />
        <Mat c="#cfd3e6" r={0.3} />
      </mesh>
      <group ref={carro}>
        <RoundedBox args={[0.3, 0.12, 0.26]} radius={0.03}>
          <Mat c="#f0c758" r={0.35} />
        </RoundedBox>
      </group>
      <mesh ref={cable}>
        <cylinderGeometry args={[0.013, 0.013, 1, 8]} />
        <Mat c="#dfe2f0" r={0.3} />
      </mesh>
      <group ref={cabeza}>
        <mesh castShadow>
          <cylinderGeometry args={[0.07, 0.13, 0.14, 24]} />
          <meshStandardMaterial color="#f0c758" roughness={0.3} metalness={0.4} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation-y={(i / 3) * Math.PI * 2 + Math.PI / 6}>
            <group ref={(g) => void (dedos.current[i] = g)} position={[0, -0.05, 0.1]}>
              {/* dedo: falange, codo y uña hacia dentro */}
              <mesh position={[0, -0.13, 0.07]} rotation-x={-0.5} castShadow>
                <capsuleGeometry args={[0.024, 0.26, 4, 10]} />
                <meshStandardMaterial color="#e6e9f5" roughness={0.25} metalness={0.5} />
              </mesh>
              <mesh position={[0, -0.36, 0.09]} rotation-x={0.42} castShadow>
                <capsuleGeometry args={[0.022, 0.2, 4, 10]} />
                <meshStandardMaterial color="#e6e9f5" roughness={0.25} metalness={0.5} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </>
  );
}

type Salida = { titulo: string; texto: string; foto?: string; clave: number };

/** Día 30: máquina de gancho. Los premios dan mensajes; las cápsulas de relleno, chistes. */
export default function Gancho() {
  const [ganados, setGanados] = useStored<number[]>('gancho', []);
  const [partida, setPartida] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const bolas = useMemo(() => llenar(ganados), [partida]);
  const mando = useRef<Mando>({ x: 0.2, bajar: false });
  const falla = useRef(ganados.length === 0);
  const agarre = useRef<{ x: number; x0: number } | null>(null);
  const [movido, setMovido] = useState(false);
  const [libre, setLibre] = useState(true);
  const [aviso, setAviso] = useState('');
  const [salida, setSalida] = useState<Salida | null>(null);
  const escena = useRef<HTMLDivElement>(null);
  const bromas = useRef(0);
  const total = gancho.premios.length;
  const vacia = ganados.length >= total;

  const mover = (x: number) => {
    mando.current.x = Math.min(1.05, Math.max(-1.05, x));
    setMovido(true);
  };
  const alSalir = useCallback(
    (b: Bola) => {
      if (b.premio >= 0) {
        const p = gancho.premios[b.premio];
        setSalida({ ...p, clave: b.id });
        setGanados((g) => (g.includes(b.premio) ? g : [...g, b.premio]));
        [0, 4, 7, 12].forEach((n, i) => window.setTimeout(() => tic(n), i * 90));
        burst(originOf(escena.current));
      } else {
        setSalida({ titulo: 'Mala suerte', texto: gancho.relleno[bromas.current++ % gancho.relleno.length], clave: b.id });
        golpe();
      }
    },
    [setGanados],
  );
  const alEscapar = useCallback(() => {
    golpe();
    setAviso(gancho.escapa);
    window.setTimeout(() => setAviso(''), 3200);
  }, []);

  return (
    <div className="gancho">
      <div
        ref={escena}
        className="gancho-escena"
        role="slider"
        tabIndex={0}
        aria-label="Gancho"
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(mando.current.x * 100)}
        onPointerDown={(ev) => {
          if (!libre || salida) return;
          ev.currentTarget.setPointerCapture(ev.pointerId);
          agarre.current = { x: ev.clientX, x0: mando.current.x };
        }}
        onPointerMove={(ev) => {
          const a = agarre.current;
          if (a) mover(a.x0 + ((ev.clientX - a.x) / ev.currentTarget.clientWidth) * 3.1);
        }}
        onPointerUp={() => (agarre.current = null)}
        onPointerCancel={() => (agarre.current = null)}
        onKeyDown={(ev) => {
          if (ev.key === 'ArrowLeft') mover(mando.current.x - 0.12);
          if (ev.key === 'ArrowRight') mover(mando.current.x + 0.12);
        }}
      >
        <Lienzo>{() => <Maquina key={partida} bolas={bolas} mando={mando} falla={falla} onSale={alSalir} onEscapa={alEscapar} onLibre={setLibre} />}</Lienzo>
        <AnimatePresence>
          {(aviso || (!movido && libre)) && !salida && (
            <motion.p key={aviso || 'pista'} className="gancho-pista" aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {aviso || `← ${gancho.pista} →`}
            </motion.p>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {salida && (
            <motion.div key={salida.clave} className="gancho-premio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onPointerDown={(ev) => ev.stopPropagation()}>
              <motion.div className="gancho-tarjeta" role="status" initial={{ scale: 0.2, y: 190, rotate: -16 }} animate={{ scale: 1, y: 0, rotate: 0 }} exit={{ scale: 0.7, y: 40 }} transition={{ type: 'spring', stiffness: 230, damping: 17 }}>
                {salida.foto && <img src={salida.foto} alt="" />}
                <h3>{salida.titulo}</h3>
                <p>{salida.texto}</p>
                <button type="button" className="btn" onClick={() => setSalida(null)}>
                  {vacia ? 'Cerrar' : 'Otra partida'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {vacia && !salida ? (
        <button
          type="button"
          className="btn btn-gold"
          onClick={() => {
            setGanados([]);
            // el montón se rehace con todos los premios
            window.setTimeout(() => setPartida((p) => p + 1), 0);
          }}
        >
          {gancho.rellenar}
        </button>
      ) : (
        <button type="button" className="btn btn-gold" disabled={!libre || !!salida} onClick={() => ((mando.current.bajar = true), setMovido(true))}>
          {gancho.boton}
        </button>
      )}
      <p className="gancho-cuenta">{vacia ? gancho.fin : `${ganados.length} de ${total} premios`}</p>
    </div>
  );
}
