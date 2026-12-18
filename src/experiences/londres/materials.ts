import * as THREE from 'three';
import { MATERIALS, quality } from './config';

/**
 * Materiales PBR procedurales: color (sRGB), normal, rugosidad y oclusión (lineales),
 * todos generados a partir de un mismo campo de altura para que encajen entre sí.
 * Son repetibles sin costuras (ruido periódico) y se cachean.
 */

export type PBRSet = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido de valor periódico (tileable) con fbm. */
function makeNoise(seed: number) {
  const R = rng(seed);
  const P = 256;
  const tab = new Float32Array(P * P);
  for (let i = 0; i < tab.length; i++) tab[i] = R();
  const v = (x: number, y: number, per: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const m = (a: number) => ((a % per) + per) % per;
    const s = (a: number, b: number) => tab[(m(b) % P) * P + (m(a) % P)];
    return (s(xi, yi) * (1 - u) + s(xi + 1, yi) * u) * (1 - w) + (s(xi, yi + 1) * (1 - u) + s(xi + 1, yi + 1) * u) * w;
  };
  /** fbm en [0,1]; `f` = frecuencia base (celdas por tile), periódico en el tile. */
  return (x: number, y: number, f: number, oct = 4) => {
    let a = 0.5, t = 0, n = 0;
    for (let o = 0; o < oct; o++) {
      const p = f * (1 << o);
      t += a * v(x * p, y * p, p);
      n += a;
      a *= 0.5;
    }
    return t / n;
  };
}

type Field = { size: number; h: Float32Array; r: Float32Array; ao: Float32Array; col: Float32Array };

function field(size: number): Field {
  return { size, h: new Float32Array(size * size), r: new Float32Array(size * size), ao: new Float32Array(size * size).fill(1), col: new Float32Array(size * size * 3) };
}

function toTextures(F: Field, normalStrength: number, repeat = 1): PBRSet {
  const s = F.size;
  const make = (fill: (i: number, out: Uint8ClampedArray, j: number) => void, srgb: boolean) => {
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d')!;
    const id = g.createImageData(s, s);
    for (let i = 0; i < s * s; i++) fill(i, id.data, i * 4);
    g.putImageData(id, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = MATERIALS.anisotropy;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  const map = make((i, d, j) => {
    d[j] = Math.min(255, F.col[i * 3] * 255);
    d[j + 1] = Math.min(255, F.col[i * 3 + 1] * 255);
    d[j + 2] = Math.min(255, F.col[i * 3 + 2] * 255);
    d[j + 3] = 255;
  }, true);
  const normalMap = make((i, d, j) => {
    const x = i % s, y = (i / s) | 0;
    const hx = F.h[y * s + ((x + 1) % s)] - F.h[y * s + ((x - 1 + s) % s)];
    const hy = F.h[((y + 1) % s) * s + x] - F.h[((y - 1 + s) % s) * s + x];
    let nx = -hx * normalStrength, ny = hy * normalStrength, nz = 1;
    const l = Math.hypot(nx, ny, nz);
    nx /= l;
    ny /= l;
    nz /= l;
    d[j] = (nx * 0.5 + 0.5) * 255;
    d[j + 1] = (ny * 0.5 + 0.5) * 255;
    d[j + 2] = (nz * 0.5 + 0.5) * 255;
    d[j + 3] = 255;
  }, false);
  const roughnessMap = make((i, d, j) => {
    // canal G = rugosidad (convención de three.js); R = oclusión para aoMap
    d[j] = F.ao[i] * 255;
    d[j + 1] = Math.min(255, F.r[i] * 255);
    d[j + 2] = 0;
    d[j + 3] = 255;
  }, false);
  return { map, normalMap, roughnessMap, aoMap: roughnessMap };
}

const cache = new Map<string, PBRSet>();
function cached(key: string, build: () => PBRSet) {
  const k = `${key}:${quality()}`;
  if (!cache.has(k)) cache.set(k, build());
  return cache.get(k)!;
}

const hex = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Sillería de piedra de Portland: hiladas, juntas, poros y regueros de hollín. Tile = 2 × 2 m. */
export function portlandStone(): PBRSet {
  return cached('stone', () => {
    const s = MATERIALS.texSize[quality()];
    const F = field(s);
    const N = makeNoise(3), N2 = makeNoise(9);
    const R = rng(5);
    const rows = 4, blockVar = Array.from({ length: 64 }, () => R());
    const base = hex('#c9bca2');
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const row = Math.floor(v * rows);
        const off = row % 2 ? 0.25 : 0;
        const bu = (u + off) * 2, col = Math.floor(bu);
        const fu = bu - col, fv = v * rows - row;
        const edge = Math.min(fu, 1 - fu, fv * 0.5, (1 - fv) * 0.5);
        const joint = THREE.MathUtils.smoothstep(edge, 0.004, 0.012);
        const pores = N(u, v, 64, 3);
        const broad = N2(u, v, 4, 4);
        const i = y * s + x;
        const bv = blockVar[(row * 7 + col) % 64];
        F.h[i] = joint * (0.6 + broad * 0.3) + pores * 0.08 + (1 - joint) * -0.2;
        F.r[i] = 0.78 + pores * 0.15 - (1 - joint) * -0.1;
        F.ao[i] = 0.55 + 0.45 * joint;
        // hollín: regueros verticales más oscuros
        const streak = Math.pow(N2(u * 0.5, v * 0.05, 16, 2), 3);
        const k = (0.82 + bv * 0.14 + broad * 0.1 - streak * 0.35) * (0.55 + 0.45 * joint);
        F.col[i * 3] = base[0] * k;
        F.col[i * 3 + 1] = base[1] * k;
        F.col[i * 3 + 2] = base[2] * k * 0.97;
      }
    return toTextures(F, 6);
  });
}

/** Ladrillo londinense (aparejo inglés) con mortero hundido. Tile = 1 × 1 m. */
export function londonBrick(red = false): PBRSet {
  return cached(`brick${red}`, () => {
    const s = MATERIALS.texSize[quality()];
    const F = field(s);
    const N = makeNoise(red ? 17 : 13);
    const R = rng(red ? 2 : 1);
    const courses = 13, perRow = 4.5;
    const tones = Array.from({ length: 128 }, () => R());
    const a = hex(red ? '#8e3a2a' : '#a8875a'), b = hex(red ? '#5e2418' : '#6d5a44'), mortar = hex('#b8ae9c');
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s;
        const row = Math.floor(v * courses);
        const off = row % 2 ? 0.5 / perRow : 0;
        const bu = (u + off) * perRow, col = Math.floor(bu);
        const fu = bu - col, fv = v * courses - row;
        const edge = Math.min(fu * 2.1, (1 - fu) * 2.1, fv, 1 - fv);
        const brick = THREE.MathUtils.smoothstep(edge, 0.05, 0.1);
        const tn = tones[(row * 11 + col) % 128];
        const grain = N(u, v, 48, 3);
        const i = y * s + x;
        F.h[i] = brick * (0.7 + grain * 0.2) + (1 - brick) * 0.1 * grain;
        F.r[i] = brick ? 0.82 + grain * 0.12 : 0.95;
        F.ao[i] = 0.5 + 0.5 * brick;
        for (let c = 0; c < 3; c++) {
          const bc = a[c] * (1 - tn) + b[c] * tn;
          F.col[i * 3 + c] = (bc * (0.85 + grain * 0.3)) * brick + mortar[c] * 0.8 * (1 - brick);
        }
      }
    return toTextures(F, 8);
  });
}

/** Revoco pintado (Carnaby), con desconchones suaves. */
export function stucco(color: string): PBRSet {
  return cached(`stucco${color}`, () => {
    const s = Math.min(512, MATERIALS.texSize[quality()]);
    const F = field(s);
    const N = makeNoise(21);
    const c = hex(color);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s, i = y * s + x;
        const n = N(u, v, 24, 4), big = N(u, v, 3, 3);
        F.h[i] = n * 0.4;
        F.r[i] = 0.7 + n * 0.2;
        F.ao[i] = 0.9 + n * 0.1;
        const k = 0.85 + big * 0.2 + (n - 0.5) * 0.08;
        for (let j = 0; j < 3; j++) F.col[i * 3 + j] = c[j] * k;
      }
    return toTextures(F, 3);
  });
}

/** Asfalto mojado con árido y charcos (los charcos son lisos: reflejan más). Tile = 8 × 8 m. */
export function wetAsphalt(): PBRSet {
  return cached('asphalt', () => {
    const s = MATERIALS.texSize[quality()];
    const F = field(s);
    const N = makeNoise(42), P = makeNoise(77);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s, i = y * s + x;
        const grit = N(u, v, 128, 2);
        const puddle = THREE.MathUtils.smoothstep(P(u, v, 3, 4), 0.55, 0.62);
        F.h[i] = grit * (1 - puddle) * 0.6;
        F.r[i] = 0.62 + grit * 0.2 - puddle * 0.62;
        F.ao[i] = 0.85 + grit * 0.15;
        const k = (0.16 + grit * 0.08) * (1 - puddle * 0.35);
        F.col[i * 3] = k;
        F.col[i * 3 + 1] = k;
        F.col[i * 3 + 2] = k * 1.06;
      }
    return toTextures(F, 4);
  });
}

/** Losas de piedra de York de la acera. Tile = 2 × 2 m. */
export function yorkPaving(): PBRSet {
  return cached('paving', () => {
    const s = Math.min(512, MATERIALS.texSize[quality()]);
    const F = field(s);
    const N = makeNoise(8);
    const R = rng(4);
    const tones = Array.from({ length: 32 }, () => R());
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s, i = y * s + x;
        const row = Math.floor(v * 3), off = row % 2 ? 0.17 : 0;
        const bu = (u + off) * 2, col = Math.floor(bu), fu = bu - col, fv = v * 3 - row;
        const edge = Math.min(fu, 1 - fu, fv * 0.67, (1 - fv) * 0.67);
        const slab = THREE.MathUtils.smoothstep(edge, 0.006, 0.016);
        const n = N(u, v, 32, 4);
        const t = tones[(row * 5 + col) % 32];
        F.h[i] = slab * (0.5 + n * 0.3);
        F.r[i] = 0.6 + n * 0.25 - (1 - slab) * 0.3;
        F.ao[i] = 0.6 + 0.4 * slab;
        const k = (0.34 + t * 0.12 + n * 0.1) * (0.6 + 0.4 * slab);
        F.col[i * 3] = k * 1.02;
        F.col[i * 3 + 1] = k;
        F.col[i * 3 + 2] = k * 0.95;
      }
    return toTextures(F, 5);
  });
}

/** Hierro fundido pintado (farolas, barandillas): ligero picado y brillo satinado. */
export function paintedIron(): PBRSet {
  return cached('iron', () => {
    const s = 256;
    const F = field(s);
    const N = makeNoise(31);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const u = x / s, v = y / s, i = y * s + x;
        const n = N(u, v, 32, 3);
        F.h[i] = n * 0.3;
        F.r[i] = 0.38 + n * 0.25;
        F.ao[i] = 1;
        const k = 0.05 + n * 0.03;
        F.col[i * 3] = k * 0.8;
        F.col[i * 3 + 1] = k;
        F.col[i * 3 + 2] = k * 0.85;
      }
    return toTextures(F, 2);
  });
}

/* ─────────────── Materiales listos para usar ─────────────── */

const mats = new Map<string, THREE.Material>();

function pbr(key: string, set: PBRSet, opts: THREE.MeshStandardMaterialParameters, repeat: [number, number] = [1, 1]) {
  const k = `${key}:${quality()}:${repeat.join('x')}`;
  if (!mats.has(k)) {
    const clone = (t: THREE.Texture) => {
      const c = t.clone();
      c.repeat.set(repeat[0], repeat[1]);
      c.needsUpdate = true;
      return c;
    };
    const rough = clone(set.roughnessMap);
    mats.set(k, new THREE.MeshStandardMaterial({ map: clone(set.map), normalMap: clone(set.normalMap), roughnessMap: rough, aoMap: rough, aoMapIntensity: 1, roughness: 1, metalness: 0, ...opts }));
  }
  return mats.get(k) as THREE.MeshStandardMaterial;
}

export const M = {
  stone: (repeat: [number, number] = [1, 1], tint = '#ffffff') => pbr(`stone${tint}`, portlandStone(), { color: tint, normalScale: new THREE.Vector2(1, 1) }, repeat),
  brick: (repeat: [number, number] = [1, 1], red = false) => pbr(`brick${red}`, londonBrick(red), { normalScale: new THREE.Vector2(1.2, 1.2) }, repeat),
  stucco: (color: string, repeat: [number, number] = [1, 1]) => pbr(`stucco${color}`, stucco(color), {}, repeat),
  asphalt: (repeat: [number, number]) => pbr('asphalt', wetAsphalt(), { normalScale: new THREE.Vector2(0.6, 0.6) }, repeat),
  paving: (repeat: [number, number]) => pbr('paving', yorkPaving(), {}, repeat),
  iron: () => pbr('iron', paintedIron(), { metalness: 0.6, color: '#ffffff' }),
  ironGreen: () => pbr('ironG', paintedIron(), { metalness: 0.5, color: '#3c6a50' }),
  redPaint: () => {
    const k = `red:${quality()}`;
    if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: '#b01717', roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, metalness: 0.1 }));
    return mats.get(k) as THREE.MeshPhysicalMaterial;
  },
  /** Cristal de ventana apagada: refleja el entorno. */
  darkGlass: () => {
    const k = 'darkGlass';
    if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: '#141922', roughness: 0.06, metalness: 0.9, clearcoat: 1, envMapIntensity: 1.4 }));
    return mats.get(k) as THREE.MeshPhysicalMaterial;
  },
  /** Ventana encendida: interior cálido emisivo (bloom selectivo). */
  litGlass: () => {
    const k = 'litGlass';
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: '#2a1a10', emissive: '#ffbf7a', emissiveIntensity: 1.6, roughness: 0.2 }));
    return mats.get(k) as THREE.MeshStandardMaterial;
  },
  gold: () => {
    const k = 'gold';
    if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: '#d4a64a', metalness: 1, roughness: 0.28, clearcoat: 0.4 }));
    return mats.get(k) as THREE.MeshPhysicalMaterial;
  },
  bronze: () => {
    const k = 'bronze';
    if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: '#4a3422', metalness: 1, roughness: 0.42 }));
    return mats.get(k) as THREE.MeshPhysicalMaterial;
  },
  slate: () => {
    const k = 'slate';
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: '#3a434a', roughness: 0.55, metalness: 0.2 }));
    return mats.get(k) as THREE.MeshStandardMaterial;
  },
};

/**
 * Piedra iluminada por focos (monumentos): PBR de Portland con un leve emisivo cálido
 * que imita los focos desde abajo. Usa UV en metros (ver `WorldUV`), así que no se estira.
 */
export function floodStone(tint = '#ffffff', glow = '#000000', glowIntensity = 0) {
  const k = `flood${tint}${glow}${glowIntensity}:${quality()}`;
  if (!mats.has(k)) {
    const set = portlandStone();
    const rough = set.roughnessMap.clone();
    const m = new THREE.MeshStandardMaterial({ map: set.map.clone(), normalMap: set.normalMap.clone(), roughnessMap: rough, aoMap: rough, color: tint, emissive: glow, emissiveIntensity: glowIntensity, roughness: 1 });
    [m.map, m.normalMap, m.roughnessMap].forEach((t) => {
      if (!t) return;
      t.repeat.set(0.5, 0.5);
      t.needsUpdate = true;
    });
    m.userData.worldUV = true;
    mats.set(k, m);
  }
  return mats.get(k) as THREE.MeshStandardMaterial;
}

/**
 * Recalcula las UV de las mallas con material `worldUV` proyectando por la cara dominante,
 * en metros reales: la textura de piedra tiene el mismo tamaño en un pilar que en una fachada.
 */
export function applyWorldUV(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  const s = new THREE.Vector3();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
    const mat = mesh.material as THREE.Material;
    if (!mat || Array.isArray(mat) || !mat.userData?.worldUV) return;
    const g = mesh.geometry;
    if (g.userData.worldUV) return;
    mesh.getWorldScale(s);
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
    if (!pos || !nor) return;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) * s.x, y = pos.getY(i) * s.y, z = pos.getZ(i) * s.z;
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
      if (ny >= nx && ny >= nz) uv.set([x, z], i * 2);
      else if (nx >= nz) uv.set([z, y], i * 2);
      else uv.set([x, y], i * 2);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.userData.worldUV = true;
  });
}
