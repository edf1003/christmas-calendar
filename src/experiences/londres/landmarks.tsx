import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Glow, LightPoints, catenary } from './kit';
import { adventTexture, clockTexture, gothicTexture, ledTexture, rng } from './textures';

const stoneLit = (c = '#d8c7a6') => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });

/* ─────────────── Fortnum & Mason: fachada-calendario de Adviento ─────────────── */

export function Fortnum({ z = -26 }: { z?: number }) {
  const { mat, dispose } = useMemo(() => {
    const a = adventTexture();
    const m = new THREE.MeshStandardMaterial({ map: a.map, emissiveMap: a.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.5, roughness: 0.85 });
    return { mat: m, dispose: () => [m, a.map, a.emissiveMap].forEach((d) => d.dispose()) };
  }, []);
  const clock = useMemo(() => clockTexture(), []);
  useEffect(() => () => { dispose(); clock.dispose(); }, [dispose, clock]);
  const nil = '#86c9b3';
  const pts = useMemo(() => {
    const out: number[] = [];
    for (let x = -18; x <= 18; x += 0.32) out.push(x, 4.6 + Math.sin(x * 1.1) * 0.15, z + 0.9);
    return out;
  }, [z]);
  return (
    <group>
      <mesh position={[0, 11, z - 7.2]} material={stoneLit('#4a4036')}>
        <boxGeometry args={[46, 22, 14]} />
      </mesh>
      <mesh position={[0, 12, z]} material={mat}>
        <planeGeometry args={[40, 15]} />
      </mesh>
      {/* planta baja: escaparates con toldos verde agua */}
      {Array.from({ length: 12 }, (_, i) => {
        const x = -16.5 + i * 3;
        return (
          <group key={i} position={[x, 0, z + 0.05]}>
            <mesh position={[0, 2, 0]}>
              <planeGeometry args={[2.4, 3.2]} />
              <meshStandardMaterial color="#ffd9a0" emissive="#ffc27a" emissiveIntensity={1.4} />
            </mesh>
            <mesh position={[0, 3.9, 0.45]} rotation-x={0.5}>
              <boxGeometry args={[2.7, 0.06, 1.2]} />
              <meshStandardMaterial color={nil} roughness={0.7} />
            </mesh>
            <mesh position={[1.5, 2, 0.1]}>
              <boxGeometry args={[0.3, 4, 0.3]} />
              <meshStandardMaterial color="#2d2a26" roughness={0.8} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 4.5, z + 0.3]}>
        <boxGeometry args={[40, 0.5, 0.6]} />
        <meshStandardMaterial color="#c9b896" roughness={0.8} />
      </mesh>
      <mesh position={[0, 19.8, z + 0.4]}>
        <boxGeometry args={[42, 0.9, 1]} />
        <meshStandardMaterial color="#c9b896" roughness={0.8} />
      </mesh>
      {/* reloj con su templete */}
      <group position={[0, 22.5, z + 0.6]}>
        <mesh position={[0, 0, -0.3]}>
          <boxGeometry args={[4.4, 5, 1]} />
          <meshStandardMaterial color="#86c9b3" roughness={0.6} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} position={[0, 0.2, 0.25]}>
          <cylinderGeometry args={[1.6, 1.6, 0.2, 40]} />
          <meshStandardMaterial color="#c9a24c" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.2, 0.36]}>
          <circleGeometry args={[1.35, 40]} />
          <meshStandardMaterial map={clock} emissiveMap={clock} emissive="#ffffff" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 3, -0.3]}>
          <coneGeometry args={[2.6, 1.8, 4]} />
          <meshStandardMaterial color="#5a6a66" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>
      <LightPoints points={pts} size={0.12} intensity={3} />
      <Glow position={[0, 22.7, z + 1.2]} scale={6} color="#fff1cc" opacity={0.35} />
    </group>
  );
}

/* ─────────────── Burlington Arcade: techo acristalado ─────────────── */

export function ArcadeRoof({ half = 3.4, from = 2, to = -60, y = 6.4 }: { half?: number; from?: number; to?: number; y?: number }) {
  const ribs = useMemo(() => {
    const out: number[] = [];
    for (let z = from; z > to; z -= 3) out.push(z);
    return out;
  }, [from, to]);
  const lights = useMemo(() => {
    const out: number[] = [];
    for (const z of ribs) {
      for (let a = 0.15; a < Math.PI - 0.1; a += 0.14) out.push(-Math.cos(a) * (half - 0.05), y + Math.sin(a) * 1.6, z);
    }
    for (const s of [-1, 1]) for (let z = from; z > to; z -= 0.4) out.push(s * (half - 0.1), 4.4 + Math.sin(z * 0.9) * 0.2, z);
    return out;
  }, [ribs, half, y, from, to]);
  const rib = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: 0.6 }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a1820', roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), []);
  return (
    <group>
      {ribs.map((z) => (
        <group key={z}>
          <mesh position={[0, y, z]} material={rib}>
            <torusGeometry args={[half, 0.07, 6, 24, Math.PI]} />
          </mesh>
          <group position={[0, y + 1.2, z - 1.5]}>
            <mesh position={[0, -0.6, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 1.2, 4]} />
              <meshStandardMaterial color="#111" />
            </mesh>
            <mesh position={[0, -1.35, 0]}>
              <sphereGeometry args={[0.22, 16, 12]} />
              <meshStandardMaterial color="#fff" emissive="#ffcf86" emissiveIntensity={4} toneMapped={false} />
            </mesh>
            <Glow position={[0, -1.35, 0]} scale={2.2} color="#ffc478" opacity={0.5} />
          </group>
        </group>
      ))}
      <mesh position={[0, y + 0.8, (from + to) / 2]} rotation-z={Math.PI} material={glass}>
        <cylinderGeometry args={[half, half, from - to, 24, 1, true, 0, Math.PI]} />
      </mesh>
      <LightPoints points={lights} size={0.09} intensity={2.6} />
      {/* entrada luminosa al fondo */}
      <mesh position={[0, 3.3, to - 0.5]}>
        <planeGeometry args={[half * 2, 6.6]} />
        <meshStandardMaterial color="#000" emissive="#ffd9a6" emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ─────────────── Selfridges: columnata gigante ─────────────── */

export function Selfridges({ x = 13, from = -6, to = -70 }: { x?: number; from?: number; to?: number }) {
  const cols = useMemo(() => {
    const out: number[] = [];
    for (let z = from; z > to; z -= 5.5) out.push(z);
    return out;
  }, [from, to]);
  const stone = useMemo(() => stoneLit('#cdbb98'), []);
  const lights = useMemo(() => {
    const out: number[] = [];
    for (const z of cols) for (let y = 6; y < 22; y += 0.3) out.push(x - 1.3, y, z - 0.01);
    return out;
  }, [cols, x]);
  return (
    <group>
      <mesh position={[x + 8, 13, (from + to) / 2]} material={stone}>
        <boxGeometry args={[16, 26, from - to + 6]} />
      </mesh>
      {cols.map((z) => (
        <group key={z} position={[x - 0.9, 0, z]}>
          <mesh position={[0, 14.5, 0]} material={stone}>
            <cylinderGeometry args={[0.75, 0.8, 15, 20]} />
          </mesh>
          <mesh position={[0, 22.3, 0]} material={stone}>
            <boxGeometry args={[2, 0.7, 2]} />
          </mesh>
          <mesh position={[0, 6.6, 0]} material={stone}>
            <boxGeometry args={[1.8, 0.8, 1.8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[x - 0.9, 23.3, (from + to) / 2]} material={stone}>
        <boxGeometry args={[2.6, 1.6, from - to + 2]} />
      </mesh>
      {/* grandes escaparates de Navidad */}
      {cols.slice(0, -1).map((z) => (
        <mesh key={z} position={[x - 0.05, 3, z - 2.75]} rotation-y={-Math.PI / 2}>
          <planeGeometry args={[4.6, 5]} />
          <meshStandardMaterial color="#ffe1a8" emissive="#ffd08a" emissiveIntensity={1.7} />
        </mesh>
      ))}
      <mesh position={[x - 1.6, 5.9, (from + to) / 2]}>
        <boxGeometry args={[3.4, 0.3, from - to]} />
        <meshStandardMaterial color="#1a1815" roughness={0.6} />
      </mesh>
      <LightPoints points={lights} size={0.1} intensity={2.4} color="#fff3dc" />
    </group>
  );
}

/** Cortinas de luz colgando sobre Oxford Street. */
export function LightCurtains({ half = 12, from = -6, to = -110, step = 11 }: { half?: number; from?: number; to?: number; step?: number }) {
  const pts = useMemo(() => {
    const out: number[] = [];
    for (let z = from; z > to; z -= step) {
      catenary(out, -half, half, z, 12.5, 0.7, 0.4);
      for (let x = -half + 1.2; x < half - 1; x += 1.2) {
        const drop = 2 + Math.sin(x * 0.9) * 0.8 + 1;
        for (let y = 0; y < drop; y += 0.28) out.push(x, 12.3 - y - 0.7 * 4 * ((x + half) / (2 * half)) * (1 - (x + half) / (2 * half)), z);
      }
    }
    return out;
  }, [half, from, to, step]);
  return <LightPoints points={pts} size={0.11} intensity={3} color="#f2f5ff" />;
}

/* ─────────────── Regent Street: los ángeles ─────────────── */

function angelStrokes() {
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const out: [number, number][][] = [];
  const sm = (pts: [number, number][], n = 24) => {
    const r: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, k = u * (pts.length - 1), j = Math.min(pts.length - 2, k | 0), f = k - j;
      r.push([lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f)]);
    }
    return r;
  };
  for (const s of [-1, 1]) {
    const tips: [number, number][] = [];
    for (let k = 0; k < 8; k++) {
      const ang = ((22 + k * 9.5) * Math.PI) / 180, L = 7.4 - Math.abs(k - 4.5) * 0.5, pts: [number, number][] = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16, bend = Math.sin(u * Math.PI) * 0.45;
        pts.push([s * (0.3 + Math.cos(ang) * L * u + Math.sin(ang) * bend), 2.3 + Math.sin(ang) * L * u - Math.cos(ang) * bend]);
      }
      out.push(pts);
      tips.push(pts[pts.length - 1]);
    }
    out.push(tips);
  }
  out.push(sm([[-0.28, 2.6], [-0.5, 1.2], [-0.8, -1.5], [-1.4, -4.6], [-1.1, -6.2]]));
  out.push(sm([[0.28, 2.6], [0.5, 1.2], [0.9, -1.2], [1.9, -4.2], [3.2, -5.6], [5.4, -6.1], [7.2, -5.6]]));
  for (let f = 0; f < 4; f++) out.push(sm([[-0.1 + f * 0.15, 1], [-0.3 + f * 0.5, -2], [-0.2 + f * 0.9, -4.4], [f * 1.5, -5.9 + f * 0.1]], 16));
  out.push(sm([[-1.1, -6.2], [0, -6.0], [1.6, -6.3], [3.4, -6.1], [5.4, -6.1]], 30));
  const head: [number, number][] = [];
  for (let a = 0; a <= 6.35; a += 0.35) head.push([Math.cos(a) * 0.3, 3.25 + Math.sin(a) * 0.36]);
  out.push(head);
  const halo: [number, number][] = [];
  for (let a = 0; a <= 6.35; a += 0.25) halo.push([Math.cos(a) * 0.55, 3.95 + Math.sin(a) * 0.16]);
  out.push(halo);
  return out;
}

/** Ángel de luz que cruza la calle, en el plano z. */
export function angelPoints(out: number[], cx: number, cy: number, z: number, rotY = 0, scale = 1.05, step = 0.12) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  for (const st of angelStrokes())
    for (let i = 0; i < st.length - 1; i++) {
      const [x0, y0] = st[i], [x1, y1] = st[i + 1];
      const n = Math.max(1, Math.round((Math.hypot(x1 - x0, y1 - y0) * scale) / step));
      for (let k = 0; k < n; k++) {
        const t = k / n, lx = (x0 + (x1 - x0) * t) * scale, ly = (y0 + (y1 - y0) * t) * scale;
        out.push(cx + lx * c, cy + ly, z - lx * s);
      }
    }
}

/* ─────────────── Liberty: fachada Tudor ─────────────── */

export function LibertyEnd({ z = -48, width = 34 }: { z?: number; width?: number }) {
  const { map } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 640;
    const g = c.getContext('2d')!;
    const R = rng(3);
    g.fillStyle = '#ebe2cd';
    g.fillRect(0, 0, 1024, 640);
    g.strokeStyle = '#1b1612';
    for (let x = 0; x <= 1024; x += 64) {
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 640);
      g.stroke();
    }
    for (let y = 0; y <= 640; y += 160) {
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    for (let y = 0; y < 640; y += 160)
      for (let x = 0; x < 1024; x += 128) {
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(x, y + 160);
        g.lineTo(x + 64, y + 80);
        g.lineTo(x + 128, y + 160);
        g.stroke();
        // ventanas emplomadas
        const lit = R() < 0.6;
        g.fillStyle = lit ? '#ffcf86' : '#26222c';
        g.fillRect(x + 20, y + 22, 88, 52);
        g.strokeStyle = 'rgba(30,20,10,.6)';
        g.lineWidth = 2;
        for (let k = 0; k < 6; k++) {
          g.beginPath();
          g.moveTo(x + 20 + k * 17, y + 22);
          g.lineTo(x + 20 + k * 17, y + 74);
          g.stroke();
        }
        g.strokeStyle = '#1b1612';
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { map: t };
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 9, -6]}>
        <boxGeometry args={[width + 4, 18, 12]} />
        <meshStandardMaterial color="#2a2420" roughness={0.9} />
      </mesh>
      <mesh position={[0, 9.5, 0.02]}>
        <planeGeometry args={[width, 15]} />
        <meshStandardMaterial map={map} emissiveMap={map} emissive="#ffb866" emissiveIntensity={0.35} roughness={0.9} />
      </mesh>
      {/* aleros y gablete */}
      {[-1, 0, 1].map((k) => (
        <mesh key={k} position={[k * 11, 19, 0]} rotation-z={Math.PI / 4}>
          <boxGeometry args={[7, 7, 1.4]} />
          <meshStandardMaterial color="#3d2b20" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 1.6, 0.3]}>
        <planeGeometry args={[width, 3]} />
        <meshStandardMaterial color="#ffdca8" emissive="#ffc884" emissiveIntensity={1.5} />
      </mesh>
      <Glow position={[0, 2, 2]} scale={[30, 8]} color="#ffbe78" opacity={0.18} />
    </group>
  );
}

/** Arcos de luces de colores sobre Carnaby Street. */
export function CarnabyArches({ half = 4.6, from = -4, to = -44 }: { half?: number; from?: number; to?: number }) {
  const { pts, cols } = useMemo(() => {
    const p: number[] = [];
    const c: number[] = [];
    const pal = [0xff5c8a, 0xffd166, 0x5ed8ff, 0x8dff7a, 0xc58bff, 0xff9d5c];
    let i = 0;
    for (let z = from; z > to; z -= 5, i++) {
      const col = pal[i % pal.length];
      for (let a = 0; a <= Math.PI; a += 0.05) {
        p.push(-Math.cos(a) * (half - 0.1), 5.6 + Math.sin(a) * 2.6, z);
        c.push(col);
      }
      for (let r = -1; r <= 1; r++)
        for (let a = 0; a < Math.PI * 2; a += 0.28) {
          p.push(r * 2.2 + Math.cos(a) * 0.7, 7.1 + Math.sin(a) * 0.7, z);
          c.push(pal[(i + r + 7) % pal.length]);
        }
    }
    return { pts: p, cols: c };
  }, [half, from, to]);
  return <LightPoints points={pts} colors={cols} size={0.16} intensity={3.4} />;
}

/* ─────────────── Piccadilly Circus: pantallas y Eros ─────────────── */

const screenFrag = /* glsl */ `
uniform float uTime; uniform float uSeed; uniform sampler2D uLed; uniform vec2 uRep; varying vec2 vUv;
vec3 pal(float t){ return 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + t)); }
void main(){
  float t = uTime * 0.25 + uSeed;
  float scene = floor(mod(t, 4.0));
  vec2 p = vUv;
  vec3 col;
  if (scene < 1.0) { col = pal(p.x * 0.6 + t) * (0.6 + 0.4 * sin(p.y * 6.0 + t * 3.0)); }
  else if (scene < 2.0) { float d = length(p - vec2(0.5 + 0.3 * sin(t * 2.0), 0.5)); col = mix(pal(t + 0.3), vec3(1.0, 0.95, 0.9), smoothstep(0.32, 0.28, d)); }
  else if (scene < 3.0) { col = mix(vec3(0.9, 0.05, 0.15), vec3(1.0, 0.85, 0.2), step(0.5, fract(p.x * 3.0 - t))); col *= 0.6 + 0.4 * step(0.25, p.y); }
  else { col = mix(vec3(0.05, 0.2, 0.9), vec3(0.2, 0.9, 1.0), p.y) + vec3(smoothstep(0.08, 0.0, abs(p.y - 0.5 - 0.1 * sin(p.x * 10.0 + t * 4.0)))); }
  float led = texture2D(uLed, vUv * uRep).r;
  gl_FragColor = vec4(col * (0.55 + 0.45 * led) * 1.35, 1.0);
}`;
const screenVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

function Screen({ position, rotationY = 0, size, seed }: { position: [number, number, number]; rotationY?: number; size: [number, number]; seed: number }) {
  const mat = useMemo(() => {
    const led = ledTexture();
    return new THREE.ShaderMaterial({ vertexShader: screenVert, fragmentShader: screenFrag, toneMapped: false, uniforms: { uTime: { value: 0 }, uSeed: { value: seed }, uLed: { value: led }, uRep: { value: new THREE.Vector2(size[0] * 6, size[1] * 6) } } });
  }, [seed, size]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
  });
  return (
    <mesh position={position} rotation-y={rotationY} material={mat}>
      <planeGeometry args={size} />
    </mesh>
  );
}

export function PiccadillyScreens() {
  // la esquina curva de las pantallas, al frente a la derecha
  const segs = 9;
  return (
    <group>
      {Array.from({ length: segs }, (_, i) => {
        const a = -0.15 - (i / (segs - 1)) * 1.2;
        const r = 30;
        const x = 2 + Math.sin(-a) * r * 0.7, z = -52 + Math.cos(a) * r * 0.45;
        return (
          <mesh key={i} position={[x + 3, 13, z - 3]} rotation-y={a * 0.6}>
            <boxGeometry args={[7, 26, 10]} />
            <meshStandardMaterial color="#3a322c" roughness={0.85} emissive="#2a1a1c" emissiveIntensity={0.6} />
          </mesh>
        );
      })}
      <Screen position={[1.5, 13.5, -42]} rotationY={0} size={[12, 8.5]} seed={1.7} />
      <Screen position={[12.7, 13.5, -39.3]} rotationY={-0.48} size={[11, 8.5]} seed={0.2} />
      <Screen position={[7, 19.9, -40.6]} rotationY={-0.24} size={[23, 4]} seed={2.9} />
      <Screen position={[20.6, 14.5, -32.6]} rotationY={-0.95} size={[8, 11]} seed={3.7} />
      <pointLight position={[10, 14, -28]} intensity={260} distance={45} color="#ff8ac0" />
    </group>
  );
}

export function Eros({ position = [-3, 0, -16] as [number, number, number] }) {
  const bronze = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a2a1c', roughness: 0.35, metalness: 0.85 }), []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6a5f55', roughness: 0.7 }), []);
  const ring = useMemo(() => {
    const out: number[] = [];
    for (let a = 0; a < Math.PI * 2; a += 0.12) out.push(Math.cos(a) * 3.6, 0.6, Math.sin(a) * 3.6);
    return out;
  }, []);
  return (
    <group position={position}>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 0.25 + k * 0.5, 0]} material={stone}>
          <cylinderGeometry args={[3.6 - k * 0.7, 3.8 - k * 0.7, 0.5, 8]} />
        </mesh>
      ))}
      <mesh position={[0, 3.4, 0]} material={bronze}>
        <cylinderGeometry args={[0.7, 1.1, 2.6, 8]} />
      </mesh>
      <mesh position={[0, 5, 0]} material={bronze}>
        <cylinderGeometry args={[1, 0.6, 0.6, 8]} />
      </mesh>
      {/* Eros: cuerpo, alas y arco */}
      <group position={[0, 5.6, 0]}>
        <mesh position={[0, 0.9, 0]} rotation-z={0.15} material={bronze}>
          <capsuleGeometry args={[0.18, 1.1, 4, 8]} />
        </mesh>
        <mesh position={[0, 1.8, 0]} material={bronze}>
          <sphereGeometry args={[0.16, 12, 10]} />
        </mesh>
        <mesh position={[0.4, 0.35, 0]} rotation-z={-0.9} material={bronze}>
          <capsuleGeometry args={[0.07, 0.7, 4, 6]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.45, 1.55, -0.15]} rotation-z={s * -0.6} scale={[0.55, 1.1, 0.08]} material={bronze}>
            <sphereGeometry args={[0.9, 12, 8]} />
          </mesh>
        ))}
        <mesh position={[-0.75, 1.3, 0.1]} rotation-z={Math.PI / 2} material={bronze}>
          <torusGeometry args={[0.55, 0.03, 4, 16, Math.PI]} />
        </mesh>
      </group>
      <LightPoints points={ring} size={0.12} intensity={2} />
      <spotLight position={[4, 2, 6]} angle={0.5} penumbra={0.6} intensity={70} distance={30} color="#ffd2a0" target-position={[0, 6, 0]} />
    </group>
  );
}

/* ─────────────── Trafalgar Square ─────────────── */

export function Trafalgar() {
  const stone = useMemo(() => stoneLit('#cfc0a2'), []);
  const tree = useMemo(() => {
    // árbol noruego: hileras verticales de bombillas blancas, como el de verdad
    const out: number[] = [];
    const H = 20;
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      for (let y = 1.5; y < H; y += 0.45) {
        const r = 5.2 * (1 - y / H) + 0.2;
        out.push(Math.cos(a) * r, y, Math.sin(a) * r);
      }
    }
    return out;
  }, []);
  const portico = useMemo(() => {
    const out: number[] = [];
    for (let x = -30; x <= 30; x += 0.6) out.push(x, 12.6, -0.2);
    return out;
  }, []);
  return (
    <group>
      {/* columna de Nelson */}
      <group position={[-6, 0, -34]}>
        <mesh position={[0, 3, 0]} material={stone}>
          <boxGeometry args={[9, 6, 9]} />
        </mesh>
        <mesh position={[0, 24, 0]} material={stone}>
          <cylinderGeometry args={[1.5, 1.8, 36, 20]} />
        </mesh>
        <mesh position={[0, 42.6, 0]}>
          <boxGeometry args={[4, 2, 4]} />
          <meshStandardMaterial color="#5a4a36" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 45, 0]}>
          <capsuleGeometry args={[0.6, 2.4, 4, 8]} />
          <meshStandardMaterial color="#2a2620" roughness={0.6} />
        </mesh>
        {/* leones */}
        {[
          [-6.5, -6.5],
          [6.5, -6.5],
          [-6.5, 6.5],
          [6.5, 6.5],
        ].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh position={[0, 1, 0]}>
              <boxGeometry args={[2.6, 2, 5]} />
              <meshStandardMaterial color="#5a5348" roughness={0.8} />
            </mesh>
            <mesh position={[0, 2.6, z > 0 ? 1.4 : -1.4]} scale={[1, 1.1, 1.1]}>
              <sphereGeometry args={[1.1, 14, 10]} />
              <meshStandardMaterial color="#1e1b17" roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh position={[0, 2.3, z > 0 ? -0.6 : 0.6]} scale={[1, 0.8, 2]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color="#1e1b17" roughness={0.4} metalness={0.7} />
            </mesh>
          </group>
        ))}
      </group>
      {/* árbol de Navidad */}
      <group position={[9, 0, -22]}>
        <mesh position={[0, 10, 0]}>
          <coneGeometry args={[5.4, 19, 16]} />
          <meshStandardMaterial color="#0f2214" roughness={0.95} />
        </mesh>
        <LightPoints points={tree} size={0.16} intensity={3.4} color="#fffaf0" />
        <Glow position={[0, 20.5, 0]} scale={3} color="#ffffff" opacity={0.7} />
      </group>
      {/* fuentes con luz bajo el agua */}
      {[-18, 8].map((x) => (
        <group key={x} position={[x, 0, -46]}>
          <mesh position={[0, 0.5, 0]} material={stone}>
            <cylinderGeometry args={[6, 6.3, 1, 32]} />
          </mesh>
          <mesh position={[0, 1.02, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[5.6, 32]} />
            <meshStandardMaterial color="#0a2a3a" emissive="#2a8ab8" emissiveIntensity={0.8} roughness={0.05} />
          </mesh>
          <mesh position={[0, 2.5, 0]} material={stone}>
            <cylinderGeometry args={[0.6, 1, 3, 12]} />
          </mesh>
        </group>
      ))}
      {/* National Gallery: pórtico y cúpula */}
      <group position={[0, 2, -68]}>
        <mesh position={[0, 6, -4]} material={stone}>
          <boxGeometry args={[80, 12, 8]} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[-7 + i * 2, 5.5, 1]} material={stone}>
            <cylinderGeometry args={[0.45, 0.5, 9, 14]} />
          </mesh>
        ))}
        <mesh position={[0, 11.5, 1]} rotation-y={Math.PI / 4} scale={[1, 0.25, 1]} material={stone}>
          <coneGeometry args={[11.3, 6, 4]} />
        </mesh>
        <mesh position={[0, 13, -3]} material={stone}>
          <cylinderGeometry args={[3.2, 3.2, 3, 16]} />
        </mesh>
        <mesh position={[0, 15.5, -3]}>
          <sphereGeometry args={[3.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#6f8a86" roughness={0.5} metalness={0.4} />
        </mesh>
        <group position={[0, 0, 0]}>
          <LightPoints points={portico} size={0.14} intensity={1.8} color="#ffe0a8" />
        </group>
        <Glow position={[0, 6, 3]} scale={[70, 18]} color="#ffcf8a" opacity={0.12} />
      </group>
      <pointLight position={[-6, 8, -28]} intensity={160} distance={40} color="#ffd9a0" />
      <pointLight position={[0, 6, -60]} intensity={220} distance={50} color="#ffcf8a" />
    </group>
  );
}

/* ─────────────── Westminster: Big Ben, Parlamento y London Eye ─────────────── */

export function BigBen({ position = [24, 0, -78] as [number, number, number] }) {
  const { shaftMat, palaceMat, dispose } = useMemo(() => {
    const g = gothicTexture(true);
    const s = new THREE.MeshStandardMaterial({ map: g.map, emissiveMap: g.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.3, roughness: 0.8 });
    const gm = gothicTexture(true);
    gm.map.repeat.set(4, 1);
    gm.emissiveMap.repeat.set(4, 1);
    const p = new THREE.MeshStandardMaterial({ map: gm.map, emissiveMap: gm.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.2, roughness: 0.8 });
    return { shaftMat: s, palaceMat: p, dispose: () => [s, p, g.map, g.emissiveMap, gm.map, gm.emissiveMap].forEach((d) => d.dispose()) };
  }, []);
  const clock = useMemo(() => clockTexture(), []);
  useEffect(() => () => { dispose(); clock.dispose(); }, [dispose, clock]);
  const gold = '#c9a050';
  return (
    <group position={position}>
      {/* torre */}
      <mesh position={[0, 30, 0]} material={shaftMat}>
        <boxGeometry args={[12, 60, 12]} />
      </mesh>
      <mesh position={[0, 66, 0]}>
        <boxGeometry args={[14, 12, 14]} />
        <meshStandardMaterial color="#b48a44" emissive="#6a4a18" emissiveIntensity={0.9} roughness={0.7} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((r) => (
        <group key={r} rotation-y={r}>
          <mesh position={[0, 66, 7.05]}>
            <circleGeometry args={[4.4, 48]} />
            <meshStandardMaterial map={clock} emissiveMap={clock} emissive="#fff5d8" emissiveIntensity={1.8} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 76, 0]}>
        <boxGeometry args={[12, 8, 12]} />
        <meshStandardMaterial color="#a8803c" emissive="#5a3a10" emissiveIntensity={0.8} roughness={0.7} />
      </mesh>
      <mesh position={[0, 88, 0]} rotation-y={Math.PI / 4}>
        <coneGeometry args={[8.5, 18, 4]} />
        <meshStandardMaterial color="#3a3222" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 98.5, 0]}>
        <cylinderGeometry args={[0.15, 0.3, 4, 6]} />
        <meshStandardMaterial color={gold} metalness={0.9} roughness={0.3} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 6, 82, sz * 6]}>
            <coneGeometry args={[0.8, 5, 4]} />
            <meshStandardMaterial color="#6a5530" roughness={0.6} />
          </mesh>
        )),
      )}
      {/* Palacio de Westminster, a lo largo del río hacia la izquierda */}
      <mesh position={[-60, 13, -8]} material={palaceMat}>
        <boxGeometry args={[110, 26, 12]} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-12 - i * 8, 29, -2.5]}>
          <coneGeometry args={[1.1, 6, 4]} />
          <meshStandardMaterial color="#7a5c2c" emissive="#3a2810" emissiveIntensity={1} />
        </mesh>
      ))}
      <Glow position={[0, 40, 8]} scale={[34, 90]} color="#ffb14a" opacity={0.16} />
      <pointLight position={[0, 20, 20]} intensity={600} distance={80} color="#ffbe6a" />
    </group>
  );
}

export function LondonEye({ position = [-70, 0, 20] as [number, number, number] }) {
  const pts = useMemo(() => {
    const out: number[] = [];
    const R = 60;
    for (let a = 0; a < Math.PI * 2; a += 0.04) out.push(0, 65 + Math.sin(a) * R, Math.cos(a) * R);
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      out.push(0, 65 + Math.sin(a) * (R + 2), Math.cos(a) * (R + 2));
    }
    return out;
  }, []);
  return (
    <group position={position} rotation-y={0.6}>
      <LightPoints points={pts} size={0.9} intensity={2.4} color="#8fb7ff" twinkle={0} />
      <mesh position={[0, 32, 0]} rotation-x={0.35}>
        <cylinderGeometry args={[0.5, 1, 66, 8]} />
        <meshStandardMaterial color="#9aa4b0" roughness={0.5} metalness={0.6} />
      </mesh>
    </group>
  );
}

/* ─────────────── St Paul's ─────────────── */

export function StPauls({ z = -78 }: { z?: number }) {
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e2d6bf', roughness: 0.85, emissive: new THREE.Color('#5a4630'), emissiveIntensity: 0.5 }), []);
  const lead = useMemo(() => new THREE.MeshStandardMaterial({ color: '#59605f', roughness: 0.45, metalness: 0.5, emissive: new THREE.Color('#1c1f22'), emissiveIntensity: 0.6 }), []);
  const cols = (n: number, w: number, y: number, h: number, zz: number, r: number) =>
    Array.from({ length: n }, (_, i) => (
      <mesh key={`${y}${i}`} position={[-w / 2 + (w * i) / (n - 1), y + h / 2, zz]} material={stone}>
        <cylinderGeometry args={[r, r * 1.05, h, 14]} />
      </mesh>
    ));
  const drum = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return (
      <mesh key={i} position={[Math.cos(a) * 15.5, 44, Math.sin(a) * 15.5 - 40]} material={stone}>
        <cylinderGeometry args={[0.55, 0.6, 10, 10]} />
      </mesh>
    );
  });
  return (
    <group position={[0, 0, z]}>
      {/* cuerpo y frente oeste */}
      <mesh position={[0, 14, -30]} material={stone}>
        <boxGeometry args={[44, 28, 60]} />
      </mesh>
      <mesh position={[0, 3, 4]} material={stone}>
        <boxGeometry args={[36, 6, 8]} />
      </mesh>
      {cols(12, 26, 6, 10, 5, 0.6)}
      <mesh position={[0, 16.6, 4]} material={stone}>
        <boxGeometry args={[28, 1.2, 4]} />
      </mesh>
      {cols(8, 18, 17.2, 8, 4.5, 0.5)}
      <mesh position={[0, 25.6, 4]} material={stone}>
        <boxGeometry args={[20, 1, 4]} />
      </mesh>
      <mesh position={[0, 28, 4]} rotation-y={Math.PI / 4} scale={[1, 0.28, 1]} material={stone}>
        <coneGeometry args={[14, 9, 4]} />
      </mesh>
      {/* torres oeste */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 17, 0, 0]}>
          <mesh position={[0, 20, 0]} material={stone}>
            <boxGeometry args={[9, 40, 9]} />
          </mesh>
          <mesh position={[0, 44, 0]} material={stone}>
            <cylinderGeometry args={[3.2, 3.6, 8, 12]} />
          </mesh>
          <mesh position={[0, 50.5, 0]} material={lead}>
            <sphereGeometry args={[2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 55, 0]} material={stone}>
            <coneGeometry args={[0.8, 5, 8]} />
          </mesh>
        </group>
      ))}
      {/* cúpula */}
      <mesh position={[0, 36, -40]} material={stone}>
        <cylinderGeometry args={[17, 17, 10, 32]} />
      </mesh>
      {drum}
      <mesh position={[0, 50, -40]} material={stone}>
        <cylinderGeometry args={[15, 15.5, 4, 32]} />
      </mesh>
      <mesh position={[0, 52, -40]} material={lead}>
        <sphereGeometry args={[15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh position={[0, 70, -40]} material={stone}>
        <cylinderGeometry args={[2, 2.4, 6, 12]} />
      </mesh>
      <mesh position={[0, 75, -40]} material={lead}>
        <sphereGeometry args={[1.2, 12, 10]} />
      </mesh>
      <mesh position={[0, 78, -40]}>
        <boxGeometry args={[0.3, 4, 0.3]} />
        <meshStandardMaterial color="#d6b060" metalness={0.9} roughness={0.3} />
      </mesh>
      <pointLight position={[0, 10, 30]} intensity={900} distance={110} color="#fff0d8" />
      <pointLight position={[0, 30, 10]} intensity={500} distance={90} color="#ffe2b8" />
    </group>
  );
}

/* ─────────────── Tower Bridge ─────────────── */

export function TowerBridge({ z = -120 }: { z?: number }) {
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cdb48a', roughness: 0.8, emissive: new THREE.Color('#6a4a22'), emissiveIntensity: 0.7 }), []);
  const blue = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6aa3c4', roughness: 0.5, metalness: 0.3, emissive: new THREE.Color('#1c3a50'), emissiveIntensity: 0.8 }), []);
  const slate = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4e5a63', roughness: 0.6 }), []);
  const deckY = 9, walkY = 44;
  const lights = useMemo(() => {
    const out: number[] = [];
    // cadenas colgantes hacia las orillas
    for (const s of [-1, 1]) {
      const x0 = s * 38, x1 = s * 140;
      for (let t = 0; t <= 1; t += 0.012) {
        const x = x0 + (x1 - x0) * t, y = 40 * (1 - t) * (1 - t) + 2 * 12 * t * (1 - t) + 16 * t * t;
        out.push(x, y, 0);
      }
    }
    for (let x = -140; x <= 140; x += 1.3) out.push(x, deckY + 2.4, 1.2);
    for (let x = -24; x <= 24; x += 0.9) out.push(x, walkY + 5.4, 1.4);
    return out;
  }, []);
  const chains = useMemo(() => {
    return [-1, 1].map((s) => {
      const pts: THREE.Vector3[] = [];
      for (let t = 0; t <= 1; t += 0.05) {
        const x = s * 38 + (s * 102) * t;
        pts.push(new THREE.Vector3(x, 40 * (1 - t) * (1 - t) + 2 * 12 * t * (1 - t) + 16 * t * t, 0));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.5, 6);
    });
  }, []);
  useEffect(() => () => chains.forEach((c) => c.dispose()), [chains]);
  const Tower = ({ x }: { x: number }) => (
    <group position={[x, 0, 0]}>
      <mesh position={[0, -2, 0]} material={stone}>
        <boxGeometry args={[22, 12, 26]} />
      </mesh>
      <mesh position={[0, 30, 0]} material={stone}>
        <boxGeometry args={[14, 50, 18]} />
      </mesh>
      {/* arco ojival del paso */}
      <mesh position={[0, deckY + 7, 9.05]}>
        <planeGeometry args={[7, 14]} />
        <meshStandardMaterial color="#15120f" emissive="#ffbf70" emissiveIntensity={0.25} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * 6.2, 0, sz * 8.2]}>
            <mesh position={[0, 58, 0]} material={stone}>
              <cylinderGeometry args={[1.6, 1.6, 8, 8]} />
            </mesh>
            <mesh position={[0, 64, 0]} material={slate}>
              <coneGeometry args={[2, 6, 8]} />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[0, 60, 0]} rotation-y={Math.PI / 4} material={slate}>
        <coneGeometry args={[8.5, 12, 4]} />
      </mesh>
      {Array.from({ length: 4 }, (_, k) => (
        <mesh key={k} position={[0, 26 + k * 6, 9.05]}>
          <planeGeometry args={[1.4, 3.2]} />
          <meshStandardMaterial color="#2a1a10" emissive="#ffc777" emissiveIntensity={1.6} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group position={[0, 0, z]}>
      <Tower x={-31} />
      <Tower x={31} />
      {[walkY, walkY + 4].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={blue}>
          <boxGeometry args={[48, 1.6, 4]} />
        </mesh>
      ))}
      <mesh position={[0, deckY, 0]} material={blue}>
        <boxGeometry args={[48, 2, 12]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 90, deckY, 0]} material={blue}>
          <boxGeometry args={[104, 2, 12]} />
        </mesh>
      ))}
      {chains.map((g, i) => (
        <mesh key={i} geometry={g} material={blue} />
      ))}
      <LightPoints points={lights} size={0.7} intensity={2.6} color="#fff0d0" twinkle={0.3} />
      <Glow position={[-31, 32, 12]} scale={[24, 70]} color="#ffbe6a" opacity={0.14} />
      <Glow position={[31, 32, 12]} scale={[24, 70]} color="#ffbe6a" opacity={0.14} />
      <pointLight position={[-31, 20, 30]} intensity={1500} distance={90} color="#ffc983" />
      <pointLight position={[31, 20, 30]} intensity={1500} distance={90} color="#ffc983" />
    </group>
  );
}

/** Siluetas lejanas de la ciudad (rascacielos de la City con ventanas). */
export function Skyline({ z = -260, spread = 300, seed = 4, count = 26 }: { z?: number; spread?: number; seed?: number; count?: number }) {
  const items = useMemo(() => {
    const R = rng(seed);
    return Array.from({ length: count }, () => ({ x: (R() - 0.5) * spread, h: 20 + R() * 90, w: 10 + R() * 20, zz: z - R() * 60 }));
  }, [z, spread, seed, count]);
  const pts = useMemo(() => {
    const R = rng(seed + 1);
    const out: number[] = [];
    for (const it of items) for (let k = 0; k < it.h / 3; k++) if (R() < 0.6) out.push(it.x + (R() - 0.5) * it.w, R() * it.h, it.zz + it.w / 2 + 0.2);
    return out;
  }, [items, seed]);
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, it.h / 2, it.zz]}>
          <boxGeometry args={[it.w, it.h, it.w]} />
          <meshStandardMaterial color="#14141c" roughness={0.8} />
        </mesh>
      ))}
      <LightPoints points={pts} size={0.8} intensity={1.4} color="#ffd8a0" twinkle={0} />
    </group>
  );
}
