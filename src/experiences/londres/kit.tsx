import { MeshReflectorMaterial } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import {
  asphaltTextures,
  facadeTextures,
  glowTexture,
  pavingTexture,
  rng,
  shopTexture,
  signTexture,
  type FacadeStyle,
} from './textures';

/* ─────────────── Cielo ─────────────── */

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const skyFrag = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uCloud; uniform float uTime; uniform float uCloudAmt;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
void main(){
  float h = clamp(vDir.y, -0.2, 1.0);
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.18, h));
  col = mix(col, uTop, smoothstep(0.18, 0.7, h));
  // nubes bajas iluminadas desde abajo por la ciudad
  vec2 uv = vDir.xz / max(0.08, vDir.y + 0.15) * 0.6 + vec2(uTime * 0.004, 0.0);
  float c = smoothstep(0.42, 0.8, fbm(uv * 1.4));
  float lit = 1.0 - smoothstep(0.0, 0.5, h);
  col = mix(col, uCloud * (0.45 + lit * 0.8), c * uCloudAmt * (1.0 - smoothstep(0.55, 0.95, h)));
  gl_FragColor = vec4(col, 1.0);
}`;

export function Sky({ top, mid, low, cloud, clouds = 0.7 }: { top: string; mid: string; low: string; cloud: string; clouds?: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uMid: { value: new THREE.Color(mid) },
          uLow: { value: new THREE.Color(low) },
          uCloud: { value: new THREE.Color(cloud) },
          uCloudAmt: { value: clouds },
          uTime: { value: 0 },
        },
      }),
    [top, mid, low, cloud, clouds],
  );
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  );
}

/* ─────────────── Suelo mojado ─────────────── */

export function WetGround({ size = [80, 220], center = [0, -60], color = '#55535c', strength = 4.5, y = 0 }: { size?: [number, number]; center?: [number, number]; color?: string; strength?: number; y?: number }) {
  const { rough, map } = asphaltTextures();
  const r = useMemo(() => {
    const t = rough.clone();
    t.repeat.set(size[0] / 14, size[1] / 14);
    t.needsUpdate = true;
    return t;
  }, [rough, size]);
  const m = useMemo(() => {
    const t = map.clone();
    t.repeat.set(size[0] / 6, size[1] / 6);
    t.needsUpdate = true;
    return t;
  }, [map, size]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[center[0], y, center[1]]}>
      <planeGeometry args={size} />
      <MeshReflectorMaterial
        map={m}
        roughnessMap={r}
        blur={[260, 80]}
        resolution={512}
        mixBlur={1}
        mixStrength={strength}
        mixContrast={1.2}
        roughness={0.75}
        metalness={0.5}
        depthScale={1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        color={color}
        mirror={0.6}
      />
    </mesh>
  );
}

/** Marcas viales: línea central discontinua y dobles amarillas junto al bordillo. */
export function RoadMarks({ half, from = 2, to = -120, center = true }: { half: number; from?: number; to?: number; center?: boolean }) {
  const dashes = useMemo(() => {
    const out: number[] = [];
    for (let z = from; z > to; z -= 9) out.push(z);
    return out;
  }, [from, to]);
  const len = from - to;
  return (
    <group position-y={0.012}>
      {center &&
        dashes.map((z) => (
          <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0, z - 2]}>
            <planeGeometry args={[0.14, 4]} />
            <meshStandardMaterial color="#cfcac0" roughness={0.6} />
          </mesh>
        ))}
      {[-1, 1].map((s) =>
        [0.25, 0.42].map((o) => (
          <mesh key={`${s}${o}`} rotation-x={-Math.PI / 2} position={[s * (half - o), 0, (from + to) / 2]}>
            <planeGeometry args={[0.1, len]} />
            <meshStandardMaterial color="#b8922e" roughness={0.6} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** Acera elevada con bordillo. */
export function Pavement({ x, width, from = 4, to = -120 }: { x: number; width: number; from?: number; to?: number }) {
  const t = useMemo(() => {
    const p = pavingTexture().clone();
    p.repeat.set(width / 1.8, (from - to) / 1.8);
    p.needsUpdate = true;
    return p;
  }, [width, from, to]);
  return (
    <group>
      <mesh position={[x, 0.07, (from + to) / 2]}>
        <boxGeometry args={[width, 0.14, from - to]} />
        <meshStandardMaterial map={t} roughness={0.55} metalness={0.1} color="#9a948c" />
      </mesh>
    </group>
  );
}

/* ─────────────── Edificios ─────────────── */

type BuildingProps = {
  /** x de la línea de fachada; side −1 = a la izquierda (mira a +x), +1 = a la derecha. */
  x: number;
  side: -1 | 1;
  z0: number;
  z1: number;
  height: number;
  style: FacadeStyle;
  seed: number;
  shop?: string | null;
  roof?: 'mansard' | 'parapet' | 'flat';
};

const darkStone = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.95 });
const frameMat = new THREE.MeshStandardMaterial({ color: '#15130f', roughness: 0.7, metalness: 0.2 });
const corniceMatCache = new Map<string, THREE.MeshStandardMaterial>();
function corniceMat(color: string) {
  if (!corniceMatCache.has(color)) corniceMatCache.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  return corniceMatCache.get(color)!;
}

export function Building({ x, side, z0, z1, height, style, seed, shop, roof = 'parapet' }: BuildingProps) {
  const len = z0 - z1;
  const zc = (z0 + z1) / 2;
  const depth = 14;
  const { mat, shopMat, signMat, dispose } = useMemo(() => {
    const f = facadeTextures(len, height, style, seed);
    const m = new THREE.MeshStandardMaterial({ map: f.map, emissiveMap: f.emissiveMap, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.85, roughness: 0.88 });
    let sm: THREE.MeshStandardMaterial | null = null;
    let sg: THREE.MeshStandardMaterial | null = null;
    const toDispose: { dispose(): void }[] = [m, f.map, f.emissiveMap];
    if (shop) {
      const s = shopTexture(len, seed + 1, shop);
      sm = new THREE.MeshStandardMaterial({ map: s.tex, emissiveMap: s.tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.2 });
      const st = signTexture(s.name);
      sg = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: new THREE.Color('#ffe1a8'), emissiveIntensity: 0.6, roughness: 0.5 });
      toDispose.push(sm, sg, s.tex, st);
    }
    return { mat: m, shopMat: sm, signMat: sg, dispose: () => toDispose.forEach((d) => d.dispose()) };
  }, [len, height, style, seed, shop]);
  useEffect(() => dispose, [dispose]);
  const ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const cm = corniceMat(style.tudor ? '#1a1612' : style.stone);
  const g = style.ground;
  return (
    <group>
      {/* volumen */}
      <mesh position={[x + side * (depth / 2), height / 2, zc]} material={darkStone}>
        <boxGeometry args={[depth, height, len]} />
      </mesh>
      {/* fachada */}
      <mesh position={[x - side * 0.01, height / 2, zc]} rotation-y={ry} material={mat}>
        <planeGeometry args={[len, height]} />
      </mesh>
      {/* cornisa superior, imposta sobre la planta baja y una intermedia */}
      <mesh position={[x - side * 0.35, height - 0.3, zc]} material={cm}>
        <boxGeometry args={[0.7, 0.6, len + 0.1]} />
      </mesh>
      <mesh position={[x - side * 0.18, g + 0.15, zc]} material={cm}>
        <boxGeometry args={[0.36, 0.3, len]} />
      </mesh>
      {height > 14 && (
        <mesh position={[x - side * 0.12, g + style.floorH * 2, zc]} material={cm}>
          <boxGeometry args={[0.24, 0.18, len]} />
        </mesh>
      )}
      {/* tejado */}
      {roof === 'mansard' && (
        <mesh position={[x + side * 2, height + 1.4, zc]} rotation-z={side * 0.32}>
          <boxGeometry args={[4.5, 3, len - 0.4]} />
          <meshStandardMaterial color="#2c3338" roughness={0.6} metalness={0.3} />
        </mesh>
      )}
      {roof !== 'flat' && (
        <mesh position={[x + side * 4, height + 1.2, zc - len * 0.3]}>
          <boxGeometry args={[1.2, 2.4, 0.7]} />
          <meshStandardMaterial color="#3a2a22" roughness={0.9} />
        </mesh>
      )}
      {/* escaparate hundido con marco, montantes y rótulo */}
      {shopMat && signMat && (
        <group>
          <mesh position={[x - side * 0.03, g * 0.47, zc]} rotation-y={ry} material={shopMat}>
            <planeGeometry args={[len - 1.2, g * 0.82]} />
          </mesh>
          {Array.from({ length: Math.max(2, Math.round(len / 3)) + 1 }, (_, i) => {
            const n = Math.max(2, Math.round(len / 3));
            const z = z0 - 0.6 - ((len - 1.2) * i) / n;
            return (
              <mesh key={i} position={[x - side * 0.05, g * 0.47, z]} material={frameMat}>
                <boxGeometry args={[0.18, g * 0.86, i === 0 || i === n ? 0.5 : 0.09]} />
              </mesh>
            );
          })}
          <mesh position={[x - side * 0.08, g - 0.35, zc]} rotation-y={ry} material={signMat}>
            <planeGeometry args={[len - 0.8, 0.55]} />
          </mesh>
          <mesh position={[x - side * 0.06, 0.12, zc]} material={frameMat}>
            <boxGeometry args={[0.2, 0.24, len]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/** Una fila de edificios a un lado de la calle, con alturas y anchos variados. */
export function Row({
  side,
  x,
  from = 3,
  to = -110,
  hmin = 16,
  hmax = 24,
  style,
  seed,
  shops = ['#ffd9a0', '#fff0d6', '#ffc98a', '#ffe4c4'],
  roofs = ['parapet', 'mansard', 'parapet'],
  minW = 8,
  maxW = 16,
}: {
  side: -1 | 1;
  x: number;
  from?: number;
  to?: number;
  hmin?: number;
  hmax?: number;
  style: FacadeStyle | FacadeStyle[];
  seed: number;
  shops?: string[] | null;
  roofs?: ('mansard' | 'parapet' | 'flat')[];
  minW?: number;
  maxW?: number;
}) {
  const items = useMemo(() => {
    const R = rng(seed);
    const out: { z0: number; z1: number; h: number; s: FacadeStyle; shop: string | null; roof: 'mansard' | 'parapet' | 'flat'; seed: number }[] = [];
    let z = from;
    while (z > to) {
      const w = minW + R() * (maxW - minW);
      const st = Array.isArray(style) ? style[(R() * style.length) | 0] : style;
      out.push({
        z0: z,
        z1: Math.max(to, z - w),
        h: hmin + R() * (hmax - hmin),
        s: st,
        shop: shops ? shops[(R() * shops.length) | 0] : null,
        roof: roofs[(R() * roofs.length) | 0],
        seed: (seed * 31 + out.length * 7) | 0,
      });
      z -= w;
    }
    return out;
  }, [side, x, from, to, hmin, hmax, style, seed, shops, roofs, minW, maxW]);
  return (
    <group>
      {items.map((b, i) => (
        <Building key={i} x={x} side={side} z0={b.z0} z1={b.z1} height={b.h} style={b.s} seed={b.seed} shop={b.shop} roof={b.roof} />
      ))}
    </group>
  );
}

/* ─────────────── Luces ─────────────── */

const pointsVert = /* glsl */ `
attribute float aPhase; attribute float aSize; attribute vec3 aColor;
uniform float uTime; uniform float uScale; uniform float uTwinkle;
varying vec3 vColor; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / -mv.z, 1.5, 90.0);
  float tw = sin(uTime * (1.3 + fract(aPhase * 7.0) * 2.5) + aPhase * 6.283);
  vA = 1.0 - uTwinkle * (0.5 - 0.5 * tw) * step(0.82, fract(aPhase * 13.0));
  vColor = aColor;
}`;
const pointsFrag = /* glsl */ `
uniform float uIntensity; varying vec3 vColor; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = smoothstep(0.35, 0.0, d);
  float halo = pow(max(0.0, 1.0 - d), 2.2) * 0.35;
  float a = (core + halo) * vA;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * uIntensity * (core * 1.6 + halo), a);
}`;

/** Miles de bombillas: un único Points con brillo HDR (el bloom hace el halo). */
export function LightPoints({ points, color = '#ffe8c0', size = 0.18, intensity = 3.2, twinkle = 1, colors }: { points: number[]; color?: string; size?: number; intensity?: number; twinkle?: number; colors?: number[] }) {
  const { size: vp, camera } = useThree();
  const { geo, mat } = useMemo(() => {
    const n = points.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const ph = new Float32Array(n), sz = new Float32Array(n), col = new Float32Array(n * 3);
    const base = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      ph[i] = Math.random();
      sz[i] = size * (0.85 + Math.random() * 0.3);
      const c = colors ? new THREE.Color(colors[i] ?? 0xffffff) : base;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({
      vertexShader: pointsVert,
      fragmentShader: pointsFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      uniforms: { uTime: { value: 0 }, uScale: { value: 400 }, uIntensity: { value: intensity }, uTwinkle: { value: twinkle } },
    });
    return { geo: g, mat: m };
  }, [points, color, size, intensity, twinkle, colors]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((state, dt) => {
    mat.uniforms.uTime.value += dt;
    const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
    mat.uniforms.uScale.value = (vp.height * state.viewport.dpr) / (2 * Math.tan(fov / 2));
  });
  return <points geometry={geo} material={mat} frustumCulled={false} />;
}

/** Guirnalda en catenaria de un lado a otro de la calle. */
export function catenary(out: number[], x0: number, x1: number, z: number, y: number, sag: number, step = 0.35) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z);
  }
}

/** Halo plano sobre el suelo (charco de luz) o vertical (halo de una farola). */
export function Glow({ position, scale = 3, color = '#ffb46a', opacity = 0.5, flat = false }: { position: [number, number, number]; scale?: number | [number, number]; color?: string; opacity?: number; flat?: boolean }) {
  const s = Array.isArray(scale) ? scale : [scale, scale];
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    [color, opacity],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  if (flat)
    return (
      <mesh position={position} rotation-x={-Math.PI / 2} material={mat}>
        <planeGeometry args={[s[0], s[1]]} />
      </mesh>
    );
  return (
    <sprite position={position} scale={[s[0], s[1], 1]}>
      <spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}

const postMat = new THREE.MeshStandardMaterial({ color: '#141814', roughness: 0.5, metalness: 0.6 });
const lanternMat = new THREE.MeshStandardMaterial({ color: '#fff1d0', emissive: new THREE.Color('#ffc977'), emissiveIntensity: 4, toneMapped: false });

/** Farola londinense de hierro con farol; `light` añade luz real (pocas por escena). */
export function Lamp({ position, light = false, triple = false, height = 5 }: { position: [number, number, number]; light?: boolean; triple?: boolean; height?: number }) {
  const [x, y, z] = position;
  const heads = triple ? [-0.45, 0, 0.45] : [0];
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.35, 0]} material={postMat}>
        <cylinderGeometry args={[0.16, 0.22, 0.7, 10]} />
      </mesh>
      <mesh position={[0, height / 2, 0]} material={postMat}>
        <cylinderGeometry args={[0.07, 0.1, height, 8]} />
      </mesh>
      {triple && (
        <mesh position={[0, height - 0.1, 0]} rotation-z={Math.PI / 2} material={postMat}>
          <cylinderGeometry args={[0.04, 0.04, 1.1, 6]} />
        </mesh>
      )}
      {heads.map((dx) => (
        <group key={dx} position={[dx, height + (triple && dx === 0 ? 0.25 : 0), 0]}>
          <mesh position={[0, 0.2, 0]} material={lanternMat}>
            <cylinderGeometry args={[0.16, 0.11, 0.42, 6]} />
          </mesh>
          <mesh position={[0, 0.48, 0]} material={postMat}>
            <coneGeometry args={[0.24, 0.22, 6]} />
          </mesh>
        </group>
      ))}
      <Glow position={[0, height + 0.25, 0]} scale={triple ? 3.4 : 2.4} color="#ffbf70" opacity={0.55} />
      <Glow position={[0, 0.02, 0]} scale={[7, 7]} color="#ffb060" opacity={0.18} flat />
      {light && <pointLight position={[0, height + 0.1, 0]} color="#ffbe78" intensity={30} distance={22} decay={2} />}
    </group>
  );
}

/* ─────────────── Lluvia ─────────────── */

const rainVert = /* glsl */ `
attribute float aEnd; uniform float uTime; uniform vec3 uCam;
varying float vA;
void main(){
  vec3 p = position;
  float h = 16.0;
  p.y = mod(p.y - uTime * 11.0, h);
  p.y -= aEnd * 0.35;
  p.x += aEnd * 0.06;
  vec3 w = vec3(uCam.x + p.x, p.y, uCam.z + p.z);
  vA = 1.0 - smoothstep(6.0, 16.0, length(p.xz));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const rainFrag = /* glsl */ `
varying float vA; uniform float uAmount;
void main(){ gl_FragColor = vec4(0.75, 0.8, 0.9, 0.11 * vA * uAmount); }`;

export function Rain({ amount = 1 }: { amount?: number }) {
  const { camera } = useThree();
  const { geo, mat } = useMemo(() => {
    const n = 1400;
    const pos = new Float32Array(n * 6), end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 32, y = Math.random() * 16, z = (Math.random() - 0.5) * 32;
      pos.set([x, y, z, x, y, z], i * 6);
      end[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: rainVert,
      fragmentShader: rainFrag,
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uAmount: { value: amount } },
    });
    return { geo: g, mat: m };
  }, [amount]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uCam.value.copy(camera.position);
  });
  return <lineSegments geometry={geo} material={mat} frustumCulled={false} />;
}

/* ─────────────── Gente ─────────────── */

const coatMats = ['#15141a', '#221a16', '#2c1416', '#161b24', '#1d1d1d', '#3a3028'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }));
const skinMat = new THREE.MeshStandardMaterial({ color: '#2a201a', roughness: 0.8 });
const blobMat = new THREE.MeshBasicMaterial({ map: null, color: '#000', transparent: true, opacity: 0.45, depthWrite: false });

type Walker = { x: number; z: number; v: number; ph: number; s: number; coat: number; hat: boolean; bag: boolean };

/** Peatones con abrigo que caminan por las aceras (o por toda la calle si es peatonal). */
export function People({ lanes, count = 14, zMin = -70, zMax = 0, seed = 1 }: { lanes: [number, number][]; count?: number; zMin?: number; zMax?: number; seed?: number }) {
  const walkers = useMemo<Walker[]>(() => {
    const R = rng(seed);
    return Array.from({ length: count }, () => {
      const lane = lanes[(R() * lanes.length) | 0];
      return { x: lane[0] + R() * (lane[1] - lane[0]), z: zMin + R() * (zMax - zMin), v: (R() < 0.5 ? -1 : 1) * (1 + R() * 0.5), ph: R() * 6, s: 0.92 + R() * 0.16, coat: (R() * coatMats.length) | 0, hat: R() < 0.3, bag: R() < 0.4 };
    });
  }, [lanes, count, zMin, zMax, seed]);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const legs = useRef<(THREE.Group | null)[]>([]);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    walkers.forEach((w, i) => {
      w.z += w.v * dt;
      if (w.z > zMax) w.z = zMin;
      if (w.z < zMin) w.z = zMax;
      const g = refs.current[i];
      if (g) {
        g.position.set(w.x, Math.abs(Math.sin(t * 5 * Math.abs(w.v) + w.ph)) * 0.035, w.z);
        g.rotation.y = w.v > 0 ? 0 : Math.PI;
      }
      const l = legs.current[i];
      if (l) {
        const a = Math.sin(t * 5 * Math.abs(w.v) + w.ph) * 0.45;
        (l.children[0] as THREE.Object3D).rotation.x = a;
        (l.children[1] as THREE.Object3D).rotation.x = -a;
      }
    });
  });
  return (
    <group>
      {walkers.map((w, i) => (
        <group key={i} ref={(el) => { refs.current[i] = el; }} scale={w.s}>
          <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2} material={blobMat}>
            <circleGeometry args={[0.45, 16]} />
          </mesh>
          <group ref={(el) => { legs.current[i] = el; }} position={[0, 0.85, 0]}>
            {[-0.1, 0.1].map((dx) => (
              <group key={dx} position={[dx, 0, 0]}>
                <mesh position={[0, -0.42, 0]} material={coatMats[0]}>
                  <capsuleGeometry args={[0.07, 0.7, 4, 8]} />
                </mesh>
              </group>
            ))}
          </group>
          <mesh position={[0, 1.22, 0]} material={coatMats[w.coat]}>
            <capsuleGeometry args={[0.21, 0.62, 4, 12]} />
          </mesh>
          <mesh position={[0, 1.7, 0]} material={skinMat}>
            <sphereGeometry args={[0.11, 12, 10]} />
          </mesh>
          {w.hat && (
            <mesh position={[0, 1.79, 0]} material={coatMats[1]}>
              <sphereGeometry args={[0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          )}
          {w.bag && (
            <mesh position={[0.28, 0.95, 0]} material={coatMats[5]}>
              <boxGeometry args={[0.1, 0.32, 0.34]} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/* ─────────────── Autobús de dos pisos ─────────────── */

const busRed = new THREE.MeshPhysicalMaterial({ color: '#b3141b', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
const busDark = new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: 0.6 });
const busWin = new THREE.MeshStandardMaterial({ color: '#2a2016', emissive: new THREE.Color('#ffcf8a'), emissiveIntensity: 1.1, roughness: 0.15 });
const headMat = new THREE.MeshStandardMaterial({ color: '#fff', emissive: new THREE.Color('#fff4dd'), emissiveIntensity: 6, toneMapped: false });
const tailMat = new THREE.MeshStandardMaterial({ color: '#f00', emissive: new THREE.Color('#ff2010'), emissiveIntensity: 5, toneMapped: false });

export function Bus({ lane, speed, zMin = -110, zMax = 10, start = -40 }: { lane: number; speed: number; zMin?: number; zMax?: number; start?: number }) {
  const ref = useRef<THREE.Group>(null);
  const z = useRef(start);
  useFrame((_, dt) => {
    z.current += speed * dt;
    if (z.current > zMax) z.current = zMin;
    if (z.current < zMin) z.current = zMax;
    if (ref.current) ref.current.position.z = z.current;
  });
  const toward = speed > 0; // se acerca a la cámara: vemos el frontal
  return (
    <group ref={ref} position={[lane, 0, start]} rotation-y={toward ? 0 : Math.PI}>
      <mesh position={[0, 2.3, 0]} material={busRed}>
        <boxGeometry args={[2.5, 3.9, 10.8]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} material={busDark}>
        <boxGeometry args={[2.45, 0.5, 10.6]} />
      </mesh>
      {[1.45, 3.25].map((y) => (
        <group key={y}>
          {[-1.26, 1.26].map((x) => (
            <mesh key={x} position={[x, y + 0.15, 0.3]} material={busWin}>
              <boxGeometry args={[0.02, 0.95, 9.4]} />
            </mesh>
          ))}
          <mesh position={[0, y + 0.15, 5.41]} material={busWin}>
            <boxGeometry args={[2.2, 0.95, 0.02]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 4.1, 5.41]}>
        <boxGeometry args={[1.6, 0.32, 0.02]} />
        <meshStandardMaterial color="#111" emissive="#ffb030" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      {[-0.95, 0.95].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.75, 5.42]} material={headMat}>
            <circleGeometry args={[0.13, 12]} />
          </mesh>
          <mesh position={[x, 0.9, -5.42]} rotation-y={Math.PI} material={tailMat}>
            <circleGeometry args={[0.12, 10]} />
          </mesh>
        </group>
      ))}
      {[-3.4, 3.4].map((zz) =>
        [-1.2, 1.2].map((x) => (
          <mesh key={`${zz}${x}`} position={[x, 0.5, zz]} rotation-z={Math.PI / 2} material={busDark}>
            <cylinderGeometry args={[0.5, 0.5, 0.3, 16]} />
          </mesh>
        )),
      )}
      <Glow position={[0, 0.03, 8]} scale={[4, 9]} color="#fff0d0" opacity={0.25} flat />
      <Glow position={[0, 0.03, -6.5]} scale={[3.5, 3.5]} color="#ff2a18" opacity={0.25} flat />
      <Glow position={[0.95, 0.75, 5.6]} scale={1.4} color="#fff2dc" opacity={0.9} />
      <Glow position={[-0.95, 0.75, 5.6]} scale={1.4} color="#fff2dc" opacity={0.9} />
    </group>
  );
}

/* ─────────────── Ambiente común ─────────────── */

export function Atmosphere({ fog = '#1c1520', density = 0.028, hemi = ['#8a8faa', '#3a2a1a'], hemiI = 1.1, children }: { fog?: string; density?: number; hemi?: [string, string]; hemiI?: number; children?: ReactNode }) {
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.FogExp2(fog, density);
    return () => {
      scene.fog = null;
    };
  }, [scene, fog, density]);
  return (
    <>
      <hemisphereLight args={[hemi[0], hemi[1], hemiI]} />
      {children}
    </>
  );
}
