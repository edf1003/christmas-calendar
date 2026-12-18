import { MeshReflectorMaterial } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { LIGHTS, SHADOWS, quality } from './config';
import { M, applyWorldUV, wetAsphalt } from './materials';
import { glowTexture, rng, shopTexture, signTexture, type FacadeStyle } from './textures';

/* ─────────────── Geometrías compartidas (se crean una vez) ─────────────── */

function mergeGeometries(list: THREE.BufferGeometry[]) {
  const nonIndexed = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const a of ['position', 'normal', 'uv']) {
    const arrays = nonIndexed.map((g) => g.getAttribute(a).array as Float32Array);
    const merged = new Float32Array(arrays.reduce((n, x) => n + x.length, 0));
    let o = 0;
    for (const x of arrays) {
      merged.set(x, o);
      o += x.length;
    }
    out.setAttribute(a, new THREE.BufferAttribute(merged, a === 'uv' ? 2 : 3));
  }
  return out;
}

/** Marco de ventana: anillo rectangular extruido con bisel (1 × 1, se escala por instancia). */
const windowFrameGeo = (() => {
  const s = new THREE.Shape();
  const o = 0.5, i = 0.42;
  s.moveTo(-o, -o).lineTo(o, -o).lineTo(o, o).lineTo(-o, o).lineTo(-o, -o);
  const h = new THREE.Path();
  h.moveTo(-i, -i).lineTo(-i, i).lineTo(i, i).lineTo(i, -i).lineTo(-i, -i);
  s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 2, curveSegments: 1 });
})();
/** Carpintería de guillotina: cruz fina delante del cristal. */
const sashGeo = mergeGeometries([new THREE.BoxGeometry(0.04, 1, 0.04), new THREE.BoxGeometry(1, 0.05, 0.04)]);
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitPlane = new THREE.PlaneGeometry(1, 1);

/** Perfil de cornisa clásica (sección en x = hacia fuera, y = arriba), extruido 1 m y escalado al largo. */
const corniceGeo = (() => {
  const s = new THREE.Shape();
  const pts: [number, number][] = [[0, 0], [0.08, 0], [0.1, 0.06], [0.18, 0.08], [0.2, 0.16], [0.42, 0.2], [0.46, 0.28], [0.62, 0.32], [0.66, 0.44], [0.7, 0.48], [0.7, 0.62], [0, 0.62]];
  s.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, steps: 1 });
  g.translate(0, 0, -0.5);
  return g;
})();
const stringCourseGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0).lineTo(0.12, 0.02).lineTo(0.16, 0.1).lineTo(0.16, 0.18).lineTo(0, 0.2).lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
})();

/* ─────────────── Cielo ─────────────── */

const skyVert = /* glsl */ `
varying vec3 vDir;
void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }`;
const skyFrag = /* glsl */ `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uCloud; uniform float uTime; uniform float uCloudAmt;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<6;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
void main(){
  float h = clamp(vDir.y, -0.2, 1.0);
  vec3 col = mix(uLow, uMid, smoothstep(0.0, 0.18, h));
  col = mix(col, uTop, smoothstep(0.18, 0.7, h));
  vec2 uv = vDir.xz / max(0.06, vDir.y + 0.12) * 0.55 + vec2(uTime * 0.004, uTime * 0.001);
  float c = smoothstep(0.4, 0.82, fbm(uv * 1.3));
  float lit = 1.0 - smoothstep(0.0, 0.5, h);
  col = mix(col, uCloud * (0.4 + lit * 0.85), c * uCloudAmt * (1.0 - smoothstep(0.55, 0.95, h)));
  float st = step(0.9975, hash(floor(vDir.xz / max(0.05, vDir.y) * 220.0))) * smoothstep(0.3, 0.8, h) * (1.0 - c);
  col += st * 0.6;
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
  const { camera } = useThree();
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    ref.current?.position.copy(camera.position);
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[600, 48, 24]} />
    </mesh>
  );
}

/* ─────────────── Suelo mojado (asfalto PBR + reflejo) ─────────────── */

export function WetGround({ size = [80, 220], center = [0, -60], color = '#8a8892', strength = 3.2, y = 0 }: { size?: [number, number]; center?: [number, number]; color?: string; strength?: number; y?: number }) {
  const set = wetAsphalt();
  const maps = useMemo(() => {
    const r = (t: THREE.Texture) => {
      const c = t.clone();
      c.repeat.set(size[0] / 8, size[1] / 8);
      c.needsUpdate = true;
      return c;
    };
    return { map: r(set.map), normal: r(set.normalMap), rough: r(set.roughnessMap) };
  }, [set, size]);
  const res = quality() === 'alta' ? 1024 : 512;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[center[0], y, center[1]]} receiveShadow>
      <planeGeometry args={size} />
      <MeshReflectorMaterial
        map={maps.map}
        normalMap={maps.normal}
        normalScale={new THREE.Vector2(0.35, 0.35)}
        roughnessMap={maps.rough}
        blur={[220, 60]}
        resolution={res}
        mixBlur={0.9}
        mixStrength={strength}
        mixContrast={1.15}
        roughness={1}
        metalness={0.2}
        depthScale={1.1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        color={color}
        mirror={0.75}
        distortion={0.25}
        distortionMap={maps.rough}
      />
    </mesh>
  );
}

/** Marcas viales: línea central discontinua y dobles amarillas junto al bordillo (pintura en relieve). */
export function RoadMarks({ half, from = 2, to = -120, center = true }: { half: number; from?: number; to?: number; center?: boolean }) {
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8d3c8', roughness: 0.45 }), []);
  const yellow = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c49a2c', roughness: 0.5 }), []);
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const dashes = useMemo(() => {
    const out: number[] = [];
    for (let z = from; z > to; z -= 9) out.push(z - 2);
    return out;
  }, [from, to]);
  useLayoutEffect(() => {
    const m = dashRef.current;
    if (!m) return;
    const o = new THREE.Object3D();
    dashes.forEach((z, i) => {
      o.position.set(0, 0.012, z);
      o.scale.set(0.14, 0.01, 4);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [dashes]);
  const len = from - to;
  return (
    <group>
      {center && <instancedMesh ref={dashRef} args={[unitBox, white, dashes.length]} receiveShadow />}
      {[-1, 1].map((s) =>
        [0.25, 0.42].map((o) => <mesh key={`${s}${o}`} position={[s * (half - o), 0.012, (from + to) / 2]} material={yellow} scale={[0.1, 0.01, len]} geometry={unitBox} receiveShadow />),
      )}
    </group>
  );
}

/** Acera de losas con bordillo de granito. */
export function Pavement({ x, width, from = 4, to = -120 }: { x: number; width: number; from?: number; to?: number }) {
  const len = from - to;
  const mat = M.paving([width / 2, len / 2]);
  const kerb = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6e6a66', roughness: 0.7 }), []);
  const side = Math.sign(x) || 1;
  return (
    <group>
      <mesh position={[x, 0.07, (from + to) / 2]} material={mat} receiveShadow castShadow>
        <boxGeometry args={[width, 0.14, len]} />
      </mesh>
      <mesh position={[x - side * (width / 2 - 0.15), 0.075, (from + to) / 2]} material={kerb} receiveShadow>
        <boxGeometry args={[0.3, 0.16, len]} />
      </mesh>
    </group>
  );
}

/* ─────────────── Edificios con relieve ─────────────── */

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

const STONE_TONES = ['#a8987e', '#b5a283', '#bcae92', '#cfc3ab'];
function wallMaterial(style: FacadeStyle, len: number, height: number, seed: number) {
  if (style.brick) return M.brick([len, height], seed % 3 === 0);
  if (style.tudor) return M.stucco('#e6dfcf', [len / 2, height / 2]);
  if (!STONE_TONES.includes(style.stone)) return M.stucco(style.stone, [len / 3, height / 3]);
  return M.stone([len / 2, height / 2], style.stone === '#cfc3ab' ? '#f4ead8' : '#ffffff');
}

const frameMat = new THREE.MeshStandardMaterial({ color: '#ece4d6', roughness: 0.55 });
const darkFrameMat = new THREE.MeshStandardMaterial({ color: '#15130f', roughness: 0.5, metalness: 0.2 });
const chimneyPotMat = new THREE.MeshStandardMaterial({ color: '#7a4a32', roughness: 0.85 });
type WinKey = 'lit' | 'dark' | 'frames' | 'sills' | 'heads' | 'sashes';

export function Building({ x, side, z0, z1, height, style, seed, shop, roof = 'parapet' }: BuildingProps) {
  const len = z0 - z1;
  const zc = (z0 + z1) / 2;
  const depth = 14;
  const ry = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const g = style.ground;
  const wall = wallMaterial(style, len, height, seed);
  const sideWall = style.brick ? M.brick([depth, height]) : M.stone([depth / 2, height / 2]);

  /* ventanas: posiciones y tipo (encendida / apagada), con pequeñas imperfecciones */
  const win = useMemo(() => {
    const R = rng(seed);
    const floors = Math.max(1, Math.floor((height - g - 1.4) / style.floorH));
    const bays = Math.max(1, Math.round((len / 10) * style.bays));
    const bayW = len / bays;
    const w = Math.min(bayW * 0.5, 1.35);
    const out: Record<WinKey, THREE.Matrix4[]> = { lit: [], dark: [], frames: [], sills: [], heads: [], sashes: [] };
    const o = new THREE.Object3D();
    const place = (along: number, y: number, outward: number, sx: number, sy: number, sz: number, key: WinKey) => {
      o.position.set(x - side * outward, y, z0 - along);
      o.rotation.set(0, ry, (R() - 0.5) * 0.004);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      out[key].push(o.matrix.clone());
    };
    for (let f = 0; f < floors; f++) {
      const fy = g + f * style.floorH;
      const h = Math.min(style.floorH * 0.62, 2.3) * (f === floors - 1 ? 0.8 : 1) * (f === 0 ? 1.08 : 1);
      const cy = fy + style.floorH * 0.52;
      for (let b = 0; b < bays; b++) {
        const along = (b + 0.5) * bayW;
        place(along, cy, 0.03, w, h, 1, R() < style.lit ? 'lit' : 'dark');
        place(along, cy, 0, w + 0.24, h + 0.24, 1, 'frames');
        place(along, cy, 0.06, w, h, 1, 'sashes');
        place(along, cy - h / 2 - 0.18, 0.12, w + 0.45, 0.12, 0.32, 'sills');
        if (!style.tudor && f < floors - 1) place(along, cy + h / 2 + 0.26, 0.08, w + 0.5, 0.2, 0.2, 'heads');
      }
    }
    return out;
  }, [x, side, z0, len, height, style, seed, g, ry]);

  const rLit = useRef<THREE.InstancedMesh>(null);
  const rDark = useRef<THREE.InstancedMesh>(null);
  const rFrames = useRef<THREE.InstancedMesh>(null);
  const rSills = useRef<THREE.InstancedMesh>(null);
  const rHeads = useRef<THREE.InstancedMesh>(null);
  const rSashes = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const pairs: [React.RefObject<THREE.InstancedMesh>, WinKey][] = [[rLit, 'lit'], [rDark, 'dark'], [rFrames, 'frames'], [rSills, 'sills'], [rHeads, 'heads'], [rSashes, 'sashes']];
    for (const [r, k] of pairs) {
      const m = r.current;
      if (!m) continue;
      win[k].forEach((mat, i) => m.setMatrixAt(i, mat));
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [win]);

  const shopMats = useMemo(() => {
    if (!shop) return null;
    const s = shopTexture(len, seed + 1, shop);
    const glass = new THREE.MeshStandardMaterial({ map: s.tex, emissiveMap: s.tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.25 });
    const st = signTexture(s.name);
    const sign = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: new THREE.Color('#ffe1a8'), emissiveIntensity: 0.45, roughness: 0.4 });
    return { glass, sign, dispose: () => [glass, sign, s.tex, st].forEach((d) => d.dispose()) };
  }, [shop, len, seed]);
  useEffect(() => () => shopMats?.dispose(), [shopMats]);

  const fm = style.tudor ? darkFrameMat : frameMat;
  const trim = style.brick ? frameMat : wall;
  const bays = Math.max(2, Math.round(len / 3));
  const corniceRot = side < 0 ? 0 : Math.PI;
  return (
    <group>
      <mesh position={[x + side * (depth / 2), height / 2, zc]} material={sideWall} castShadow receiveShadow>
        <boxGeometry args={[depth, height, len]} />
      </mesh>
      <mesh position={[x - side * 0.005, height / 2, zc]} rotation-y={ry} material={wall} receiveShadow>
        <planeGeometry args={[len, height]} />
      </mesh>
      <instancedMesh ref={rLit} args={[unitPlane, M.litGlass(), win.lit.length]} />
      <instancedMesh ref={rDark} args={[unitPlane, M.darkGlass(), win.dark.length]} />
      <instancedMesh ref={rFrames} args={[windowFrameGeo, fm, win.frames.length]} castShadow receiveShadow />
      <instancedMesh ref={rSashes} args={[sashGeo, fm, win.sashes.length]} />
      <instancedMesh ref={rSills} args={[unitBox, trim, win.sills.length]} castShadow receiveShadow />
      <instancedMesh ref={rHeads} args={[unitBox, trim, Math.max(1, win.heads.length)]} castShadow receiveShadow visible={win.heads.length > 0} />
      {/* cornisa moldurada e impostas */}
      <mesh geometry={corniceGeo} material={trim} position={[x, height - 0.62, zc]} rotation-y={corniceRot} scale={[side < 0 ? 1 : 1, 1, len + 0.2]} castShadow receiveShadow />
      <mesh geometry={stringCourseGeo} material={trim} position={[x, g + 0.05, zc]} rotation-y={corniceRot} scale={[1.4, 1.4, len]} castShadow receiveShadow />
      {height > 14 && <mesh geometry={stringCourseGeo} material={trim} position={[x, g + style.floorH * 2 - 0.1, zc]} rotation-y={corniceRot} scale={[1, 1, len]} castShadow />}
      {roof === 'mansard' && (
        <mesh position={[x + side * 2.2, height + 1.4, zc]} rotation-z={side * 0.34} material={M.slate()} castShadow>
          <boxGeometry args={[4.6, 3.1, len - 0.4]} />
        </mesh>
      )}
      {roof !== 'flat' && (
        <group position={[x + side * 4.5, height, zc - len * 0.28]}>
          <mesh position={[0, 1.3, 0]} material={M.brick([1, 2.6])} castShadow>
            <boxGeometry args={[1.3, 2.6, 0.8]} />
          </mesh>
          {[-0.35, 0, 0.35].map((dx) => (
            <mesh key={dx} position={[dx, 2.85, 0]} material={chimneyPotMat}>
              <cylinderGeometry args={[0.1, 0.13, 0.5, 10]} />
            </mesh>
          ))}
        </group>
      )}
      {shopMats && (
        <group>
          <mesh position={[x - side * 0.04, g * 0.48, zc]} rotation-y={ry} material={shopMats.glass}>
            <planeGeometry args={[len - 1.2, g * 0.78]} />
          </mesh>
          {Array.from({ length: bays + 1 }, (_, i) => {
            const z = z0 - 0.6 - ((len - 1.2) * i) / bays;
            const end = i === 0 || i === bays;
            return (
              <mesh key={i} position={[x - side * 0.1, g * 0.47, z]} material={end ? wall : darkFrameMat} castShadow>
                <boxGeometry args={[end ? 0.35 : 0.12, g * 0.9, end ? 0.6 : 0.08]} />
              </mesh>
            );
          })}
          <mesh position={[x - side * 0.14, g - 0.4, zc]} rotation-y={ry} material={shopMats.sign}>
            <planeGeometry args={[len - 0.8, 0.6]} />
          </mesh>
          <mesh position={[x - side * 0.1, g - 0.05, zc]} material={darkFrameMat} castShadow>
            <boxGeometry args={[0.28, 0.14, len - 0.6]} />
          </mesh>
          <mesh position={[x - side * 0.08, 0.2, zc]} material={darkFrameMat} receiveShadow>
            <boxGeometry args={[0.24, 0.4, len - 0.8]} />
          </mesh>
          <Glow position={[x - side * 2.2, 0.16, zc]} scale={[4, len * 0.9]} color={shop ?? '#ffd9a0'} opacity={0.16} flat />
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
      out.push({ z0: z, z1: Math.max(to, z - w), h: hmin + R() * (hmax - hmin), s: st, shop: shops ? shops[(R() * shops.length) | 0] : null, roof: roofs[(R() * roofs.length) | 0], seed: (seed * 31 + out.length * 7) | 0 });
      z -= w;
    }
    return out;
  }, [from, to, hmin, hmax, style, seed, shops, roofs, minW, maxW]);
  return (
    <group>
      {items.map((b, i) => (
        <Building key={i} x={x} side={side} z0={b.z0} z1={b.z1} height={b.h} style={b.s} seed={b.seed} shop={b.shop} roof={b.roof} />
      ))}
    </group>
  );
}

/* ─────────────── Luces de guirnaldas ─────────────── */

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

/** Miles de bombillas en un único Points con brillo HDR (el bloom hace el halo). */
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
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    const m = new THREE.ShaderMaterial({ vertexShader: pointsVert, fragmentShader: pointsFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uTime: { value: 0 }, uScale: { value: 400 }, uIntensity: { value: intensity }, uTwinkle: { value: twinkle } } });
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

/** Cable físico de una guirnalda (tubo que cuelga en catenaria), para que las bombillas no floten. */
export function Cable({ from, to, sag, radius = 0.025 }: { from: [number, number, number]; to: [number, number, number]; sag: number; radius?: number }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push(new THREE.Vector3(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, radius, 5);
  }, [from, to, sag, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={darkFrameMat} />;
}

/** Halo plano sobre el suelo (charco de luz) o vertical (halo de una farola). */
export function Glow({ position, scale = 3, color = '#ffb46a', opacity = 0.5, flat = false }: { position: [number, number, number]; scale?: number | [number, number]; color?: string; opacity?: number; flat?: boolean }) {
  const s = Array.isArray(scale) ? scale : [scale, scale];
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: glowTexture(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color, opacity]);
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

/* ─────────────── Farola victoriana (torneada) ─────────────── */

const lathe = (p: [number, number][], seg: number) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const postGeo = lathe([[0, 0], [0.24, 0], [0.24, 0.12], [0.2, 0.18], [0.21, 0.32], [0.16, 0.42], [0.16, 0.62], [0.12, 0.7], [0.11, 0.9], [0.095, 2.6], [0.085, 4.1], [0.12, 4.18], [0.12, 4.3], [0.08, 4.38], [0.07, 4.9], [0.11, 4.96], [0.11, 5.02], [0, 5.02]], 18);
const lanternGeo = lathe([[0, 0], [0.11, 0], [0.13, 0.04], [0.2, 0.5], [0.22, 0.54], [0, 0.54]], 6);
const lanternRoofGeo = lathe([[0, 0], [0.28, 0], [0.26, 0.05], [0.14, 0.22], [0.05, 0.32], [0.06, 0.4], [0.02, 0.48], [0, 0.5]], 6);
const lanternGlass = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: new THREE.Color('#ffc475'), emissiveIntensity: 3.2, toneMapped: false, roughness: 0.2 });

/** Farola londinense de hierro fundido con farol; `light` añade luz real (pocas por escena). */
export function Lamp({ position, light = false, triple = false, height = 5 }: { position: [number, number, number]; light?: boolean; triple?: boolean; height?: number }) {
  const [x, y, z] = position;
  const k = height / 5;
  const heads = triple ? [-0.48, 0, 0.48] : [0];
  const iron = triple ? M.ironGreen() : M.iron();
  return (
    <group position={[x, y, z]}>
      <mesh geometry={postGeo} material={iron} scale={[1, k, 1]} castShadow />
      {triple && (
        <mesh position={[0, height - 0.12, 0]} rotation-z={Math.PI / 2} material={iron}>
          <torusGeometry args={[0.48, 0.03, 6, 16, Math.PI]} />
        </mesh>
      )}
      {heads.map((dx) => (
        <group key={dx} position={[dx, height + (triple && dx === 0 ? 0.28 : 0) - (triple ? 0.1 : 0), 0]}>
          <mesh geometry={lanternGeo} material={lanternGlass} />
          <mesh geometry={lanternRoofGeo} material={iron} position={[0, 0.52, 0]} castShadow />
        </group>
      ))}
      <Glow position={[0, height + 0.3, 0]} scale={triple ? 3.2 : 2.2} color="#ffbf70" opacity={0.5} />
      <Glow position={[0, 0.16, 0]} scale={[7, 7]} color="#ffb060" opacity={0.14} flat />
      {light && <pointLight position={[0, height + 0.2, 0]} color={LIGHTS.lampColor} intensity={LIGHTS.lampIntensity} distance={LIGHTS.lampDistance} decay={2} />}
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
  p.x += aEnd * 0.05;
  vec3 w = vec3(uCam.x + p.x, p.y, uCam.z + p.z);
  vA = 1.0 - smoothstep(6.0, 16.0, length(p.xz));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const rainFrag = /* glsl */ `
varying float vA; uniform float uAmount;
void main(){ gl_FragColor = vec4(0.75, 0.8, 0.9, 0.1 * vA * uAmount); }`;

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
    const m = new THREE.ShaderMaterial({ vertexShader: rainVert, fragmentShader: rainFrag, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uCam: { value: new THREE.Vector3() }, uAmount: { value: amount } } });
    return { geo: g, mat: m };
  }, [amount]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uCam.value.copy(camera.position);
  });
  return <lineSegments geometry={geo} material={mat} frustumCulled={false} />;
}

/* ─────────────── Autobús de dos pisos (New Routemaster) ─────────────── */

/** Interior iluminado que se ve a través del cristal: techo con luz, respaldos y barras amarillas. */
function busInteriorTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#ffe7b8');
  gr.addColorStop(0.18, '#c99a62');
  gr.addColorStop(0.6, '#5a3e2a');
  gr.addColorStop(1, '#1e1510');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,250,235,.95)';
  g.fillRect(0, 4, 256, 6);
  for (let x = 6; x < 256; x += 42) {
    g.fillStyle = '#2b2350';
    g.beginPath();
    g.roundRect(x, 70, 30, 58, 6);
    g.fill();
    g.fillStyle = '#8a1f2a';
    g.fillRect(x + 3, 78, 24, 6);
  }
  g.fillStyle = '#e8c23a';
  for (let x = 32; x < 256; x += 84) g.fillRect(x, 10, 4, 118);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function busBlindTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0a0805';
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#ffb21e';
  g.font = 'bold 40px Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('24', 14, 34);
  g.font = 'bold 30px Arial, sans-serif';
  g.fillText('Piccadilly Circus', 90, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let busMats: { win: THREE.Material; band: THREE.Material; blind: THREE.Material; logo: THREE.Material; logoBar: THREE.Material } | null = null;
function getBusMats() {
  if (busMats) return busMats;
  const inside = busInteriorTexture();
  const blind = busBlindTexture();
  busMats = {
    // cristal con interior encendido: color y emisión del mismo dibujo, con barniz encima
    win: new THREE.MeshPhysicalMaterial({ map: inside, emissiveMap: inside, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.55, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 }),
    band: new THREE.MeshPhysicalMaterial({ color: '#07080a', roughness: 0.06, metalness: 0.4, clearcoat: 1 }),
    blind: new THREE.MeshStandardMaterial({ map: blind, emissiveMap: blind, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 1.4, toneMapped: false }),
    logo: new THREE.MeshStandardMaterial({ color: '#d81e05', roughness: 0.4 }),
    logoBar: new THREE.MeshStandardMaterial({ color: '#0019a8', roughness: 0.4 }),
  };
  return busMats;
}
const busDark = new THREE.MeshStandardMaterial({ color: '#0e0e10', roughness: 0.6 });
const hubMat = new THREE.MeshStandardMaterial({ color: '#8a8a90', metalness: 0.8, roughness: 0.35 });
const headMat = new THREE.MeshStandardMaterial({ color: '#fff', emissive: new THREE.Color('#fff4dd'), emissiveIntensity: 6, toneMapped: false });
const tailMat = new THREE.MeshStandardMaterial({ color: '#f00', emissive: new THREE.Color('#ff2010'), emissiveIntensity: 5, toneMapped: false });
const tyreGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 24).rotateZ(Math.PI / 2);
const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16).rotateZ(Math.PI / 2);
const BUS_L = 11.2, BUS_HW = 1.27;
const busBodyGeo = (() => {
  // perfil lateral del New Routemaster: morro inclinado y techo redondeado, extruido a lo ancho
  const s = new THREE.Shape();
  const L = BUS_L / 2;
  s.moveTo(-L, 0.35)
    .lineTo(L - 0.25, 0.35)
    .quadraticCurveTo(L + 0.05, 0.35, L + 0.05, 0.7)
    .lineTo(L + 0.05, 2.35)
    .quadraticCurveTo(L + 0.05, 2.55, L - 0.05, 2.65)
    .lineTo(L - 0.2, 3.9)
    .quadraticCurveTo(L - 0.35, 4.3, L - 0.9, 4.32)
    .lineTo(-L + 0.6, 4.32)
    .quadraticCurveTo(-L, 4.3, -L, 3.8)
    .lineTo(-L, 0.35);
  const g = new THREE.ExtrudeGeometry(s, { depth: BUS_HW * 2 - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -(BUS_HW - 0.08));
  g.rotateY(-Math.PI / 2); // el morro mira hacia +z
  return g;
})();
const plane = new THREE.PlaneGeometry(1, 1);

function BusSide({ side }: { side: 1 | -1 }) {
  const m = getBusMats();
  const x = side * (BUS_HW + 0.012);
  const ry = side * (Math.PI / 2);
  const panes: ReactNode[] = [];
  // piso de abajo: puerta delantera, ventanas y puerta central; arriba, ventanas corridas
  const lower = [-4.4, -3.2, -2.0, -0.8, 1.6, 2.8];
  const upper = [-4.6, -3.45, -2.3, -1.15, 0, 1.15, 2.3, 3.45];
  lower.forEach((z, i) => panes.push(<mesh key={`l${i}`} geometry={plane} material={m.win} position={[x, 1.85, z]} rotation-y={ry} scale={[1.08, 0.95, 1]} />));
  upper.forEach((z, i) => panes.push(<mesh key={`u${i}`} geometry={plane} material={m.win} position={[x, 3.45, z]} rotation-y={ry} scale={[1.08, 0.85, 1]} />));
  return (
    <group>
      {/* franjas de cristal oscuro que unen las ventanas, como en el bus real */}
      <mesh geometry={plane} material={m.band} position={[x * 0.999, 1.85, -0.6]} rotation-y={ry} scale={[9.4, 1.12, 1]} />
      <mesh geometry={plane} material={m.band} position={[x * 0.999, 3.45, -0.4]} rotation-y={ry} scale={[9.9, 1.02, 1]} />
      {/* escalera: cristal en diagonal junto a la puerta */}
      <mesh geometry={plane} material={m.win} position={[x, 2.65, 4.1]} rotation-y={ry} rotation-z={side * 0.55} scale={[0.5, 2.2, 1]} />
      {/* puertas */}
      {side === 1 && [3.9, 0.4].map((z) => (
        <mesh key={z} geometry={plane} material={m.win} position={[x + 0.004, 1.5, z]} rotation-y={ry} scale={[1.15, 1.95, 1]} />
      ))}
      {panes}
      {/* rueda con su buje y el arco */}
      {[-3.6, 3.7].map((z) => (
        <group key={z} position={[side * (BUS_HW - 0.14), 0.52, z]}>
          <mesh geometry={tyreGeo} material={busDark} castShadow />
          <mesh geometry={hubGeo} material={hubMat} position={[side * 0.02, 0, 0]} />
        </group>
      ))}
      {/* el símbolo de Transport for London */}
      <group position={[x + side * 0.005, 0.95, -2.4]} rotation-y={ry}>
        <mesh material={m.logo}>
          <ringGeometry args={[0.2, 0.28, 32]} />
        </mesh>
        <mesh material={m.logoBar} position={[0, 0, 0.002]}>
          <planeGeometry args={[0.72, 0.11]} />
        </mesh>
      </group>
    </group>
  );
}

export function Bus({ lane, speed, zMin = -110, zMax = 10, start = -40 }: { lane: number; speed: number; zMin?: number; zMax?: number; start?: number }) {
  const ref = useRef<THREE.Group>(null);
  const z = useRef(start);
  useFrame((_, dt) => {
    z.current += speed * dt;
    if (z.current > zMax) z.current = zMin;
    if (z.current < zMin) z.current = zMax;
    if (ref.current) ref.current.position.z = z.current;
  });
  const toward = speed > 0;
  const m = getBusMats();
  const F = BUS_L / 2 + 0.14;
  return (
    <group ref={ref} position={[lane, 0, start]} rotation-y={toward ? 0 : Math.PI}>
      <mesh geometry={busBodyGeo} material={M.redPaint()} castShadow receiveShadow />
      <mesh position={[0, 0.3, 0]} material={busDark}>
        <boxGeometry args={[BUS_HW * 2 - 0.1, 0.22, BUS_L - 0.6]} />
      </mesh>
      <BusSide side={1} />
      <BusSide side={-1} />
      {/* frente: parabrisas de abajo, letrero de destino y gran ventana de arriba */}
      <mesh geometry={plane} material={m.win} position={[0, 1.62, F]} scale={[2.2, 1.35, 1]} />
      <mesh geometry={plane} material={m.blind} position={[0, 2.52, F - 0.02]} scale={[1.9, 0.24, 1]} />
      <mesh geometry={plane} material={m.win} position={[0, 3.35, F - 0.55]} rotation-x={-0.28} scale={[2.3, 1.15, 1]} />
      {/* detrás: luna trasera de arriba */}
      <mesh geometry={plane} material={m.win} position={[0, 3.45, -BUS_L / 2 - 0.1]} rotation-y={Math.PI} scale={[2.1, 0.8, 1]} />
      {[-0.95, 0.95].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.78, F + 0.01]} material={headMat}>
            <planeGeometry args={[0.36, 0.14]} />
          </mesh>
          <mesh position={[x * 1.05, 1.0, -BUS_L / 2 - 0.1]} rotation-y={Math.PI} material={tailMat}>
            <planeGeometry args={[0.16, 0.5]} />
          </mesh>
        </group>
      ))}
      <Glow position={[0, 0.03, 8]} scale={[4, 9]} color="#fff0d0" opacity={0.22} flat />
      <Glow position={[0, 0.03, -6.8]} scale={[3.5, 3.5]} color="#ff2a18" opacity={0.22} flat />
      <Glow position={[0.95, 0.8, F + 0.1]} scale={1.3} color="#fff2dc" opacity={0.9} />
      <Glow position={[-0.95, 0.8, F + 0.1]} scale={1.3} color="#fff2dc" opacity={0.9} />
    </group>
  );
}

/* ─────────────── Luna con sombras + ambiente ─────────────── */

function Moon() {
  const ref = useRef<THREE.DirectionalLight>(null);
  const { camera, scene } = useThree();
  const q = quality();
  useEffect(() => {
    const l = ref.current;
    if (!l) return;
    scene.add(l.target);
    const c = l.shadow.camera as THREE.OrthographicCamera;
    const a = SHADOWS.area / 2;
    Object.assign(c, { left: -a, right: a, top: a, bottom: -a, near: 1, far: 300 });
    c.updateProjectionMatrix();
    return () => {
      scene.remove(l.target);
    };
  }, [scene]);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    const d = LIGHTS.moonDirection;
    l.target.position.set(camera.position.x, 0, camera.position.z - 20);
    l.position.set(l.target.position.x + d[0] * 120, d[1] * 120, l.target.position.z + d[2] * 120);
  });
  return (
    <directionalLight
      ref={ref}
      color={LIGHTS.moonColor}
      intensity={LIGHTS.moonIntensity}
      castShadow={SHADOWS.enabled}
      shadow-mapSize={[SHADOWS.mapSize[q], SHADOWS.mapSize[q]]}
      shadow-bias={SHADOWS.bias}
      shadow-normalBias={SHADOWS.normalBias}
    />
  );
}

export function Atmosphere({ fog = '#1c1520', density = 0.028, hemi = [LIGHTS.fillSky, LIGHTS.fillGround], hemiI = LIGHTS.fillIntensity, moon = true, children }: { fog?: string; density?: number; hemi?: [string, string]; hemiI?: number; moon?: boolean; children?: ReactNode }) {
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.FogExp2(fog, density);
    return () => {
      scene.fog = null;
    };
  }, [scene, fog, density]);
  // UV en metros para las piedras de los monumentos (se hace una vez por malla)
  const root = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (root.current) applyWorldUV(root.current);
  });
  return (
    <>
      <hemisphereLight args={[hemi[0], hemi[1], hemiI]} />
      {moon && <Moon />}
      <group ref={root}>{children}</group>
    </>
  );
}
