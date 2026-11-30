import * as THREE from 'three';

/**
 * Geometría artesanal de la caja de regalo.
 *
 * La caja y la tapa se generan barriendo un perfil 2D (d, y) alrededor de un rectángulo
 * "núcleo" (suma de Minkowski rectángulo + círculo). Así las esquinas verticales y todas
 * las aristas quedan redondeadas sin costuras, y las cintas pueden seguir exactamente
 * la misma silueta que la caja.
 */

export type P2 = [number, number];

export class Profile {
  pts: P2[] = [];
  marks: Record<string, number> = {};

  moveTo(d: number, y: number) {
    this.pts.push([d, y]);
    return this;
  }

  lineTo(d: number, y: number, n = 1) {
    const [d0, y0] = this.last;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      this.pts.push([d0 + (d - d0) * t, y0 + (y - y0) * t]);
    }
    return this;
  }

  /** Arco desde el ángulo a0 (que debe coincidir con el punto actual) hasta a1. */
  arc(cd: number, cy: number, r: number, a0: number, a1: number, n = 8) {
    for (let i = 1; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      this.pts.push([cd + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return this;
  }

  mark(name: string) {
    this.marks[name] = this.pts.length - 1;
    return this;
  }

  get last(): P2 {
    return this.pts[this.pts.length - 1];
  }

  slice(from: string, to: string): P2[] {
    return this.pts.slice(this.marks[from], this.marks[to] + 1);
  }
}

type SweepOptions = {
  /** Mitad del ancho y del fondo del rectángulo núcleo. */
  a: number;
  b: number;
  cornerSegs?: number;
  /** Índice de fila del perfil a partir del cual se usa el material 1. */
  split: number;
  capStart?: 'up' | 'down';
  capEnd?: 'up' | 'down';
  /** Subdivisiones de las tapas planas (para poder romperlas en jirones). */
  capSegments?: [number, number];
  /** Sombreado por vértice (oclusión ambiental falsa), 0–1. */
  shade?: (d: number, y: number, k: number) => number;
  /** Distancia de referencia para medir el perímetro en las UV. */
  uvRef: number;
};

export function sweepRoundedRect(profile: P2[], o: SweepOptions): THREE.BufferGeometry {
  const N = o.cornerSegs ?? 10;
  const corners: [number, number, number][] = [
    [o.a, o.b, 0],
    [-o.a, o.b, Math.PI / 2],
    [-o.a, -o.b, Math.PI],
    [o.a, -o.b, Math.PI * 1.5],
  ];
  const ring: { cx: number; cz: number; nx: number; nz: number }[] = [];
  for (const [cx, cz, a0] of corners) {
    for (let i = 0; i <= N; i++) {
      const th = a0 + (i / N) * (Math.PI / 2);
      ring.push({ cx, cz, nx: Math.cos(th), nz: Math.sin(th) });
    }
  }
  ring.push(ring[0]); // costura duplicada para que las UV no se doblen

  const M = ring.length;
  const us: number[] = [0];
  for (let j = 1; j < M; j++) {
    const p = ring[j - 1];
    const q = ring[j];
    const dx = q.cx + q.nx * o.uvRef - (p.cx + p.nx * o.uvRef);
    const dz = q.cz + q.nz * o.uvRef - (p.cz + p.nz * o.uvRef);
    us.push(us[j - 1] + Math.hypot(dx, dz));
  }
  const vs: number[] = [0];
  for (let k = 1; k < profile.length; k++) {
    vs.push(vs[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]));
  }

  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const shade = o.shade ?? (() => 1);

  profile.forEach(([d, y], k) => {
    const s = shade(d, y, k);
    for (let j = 0; j < M; j++) {
      const r = ring[j];
      pos.push(r.cx + r.nx * d, y, r.cz + r.nz * d);
      uv.push(us[j], vs[k]);
      col.push(s, s, s);
    }
  });

  const K = profile.length;
  const rows = (from: number, to: number) => {
    const idx: number[] = [];
    for (let k = from; k < to; k++) {
      for (let j = 0; j < M - 1; j++) {
        const i00 = k * M + j;
        const i01 = i00 + 1;
        const i10 = i00 + M;
        const i11 = i10 + 1;
        idx.push(i00, i10, i01, i01, i10, i11);
      }
    }
    return idx;
  };

  const [cx, cz] = o.capSegments ?? [1, 1];
  const cap = (k: number, dir: 'up' | 'down') => {
    const y = profile[k][1];
    const s = shade(0, y, k);
    const base = pos.length / 3;
    for (let iz = 0; iz <= cz; iz++) {
      for (let ix = 0; ix <= cx; ix++) {
        const x = -o.a + (2 * o.a * ix) / cx;
        const z = -o.b + (2 * o.b * iz) / cz;
        pos.push(x, y, z);
        uv.push(x, z);
        col.push(s, s, s);
      }
    }
    const idx: number[] = [];
    const at = (ix: number, iz: number) => base + iz * (cx + 1) + ix;
    for (let iz = 0; iz < cz; iz++) {
      for (let ix = 0; ix < cx; ix++) {
        const a = at(ix, iz);
        const b = at(ix + 1, iz);
        const c = at(ix, iz + 1);
        const d = at(ix + 1, iz + 1);
        // con x→derecha y z→hacia el espectador, (a, c, b) mira hacia arriba
        if (dir === 'up') idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
    return idx;
  };

  const g0 = [...(o.capStart ? cap(0, o.capStart) : []), ...rows(0, o.split)];
  const g1 = [...rows(o.split, K - 1), ...(o.capEnd ? cap(K - 1, o.capEnd) : [])];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex([...g0, ...g1]);
  geo.addGroup(0, g0.length, 0);
  geo.addGroup(g0.length, g1.length, 1);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Cinta plana que abraza la caja: sigue una polilínea (u, y) en un plano vertical,
 * separada de la superficie `offset` y con grosor `thickness`; se extruye a lo ancho.
 * Los bordes llevan un bisel diminuto para que la luz los dibuje.
 */
export function bandGeometry(path: P2[], offset: number, thickness: number, width: number): THREE.BufferGeometry {
  const outer: P2[] = [];
  const inner: P2[] = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[Math.max(0, i - 1)];
    const q = path[Math.min(path.length - 1, i + 1)];
    let tx = q[0] - p[0];
    let ty = q[1] - p[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const nx = ty;
    const ny = -tx;
    const [x, y] = path[i];
    outer.push([x + nx * (offset + thickness), y + ny * (offset + thickness)]);
    inner.push([x + nx * offset, y + ny * offset]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i++) shape.lineTo(outer[i][0], outer[i][1]);
  for (let i = inner.length - 1; i >= 0; i--) shape.lineTo(inner[i][0], inner[i][1]);
  shape.closePath();

  const bevel = Math.min(0.0016, thickness * 0.4);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.6,
    bevelSegments: 2,
    steps: 1,
  });
  geo.translate(0, 0, -(width - bevel * 2) / 2);
  geo.computeVertexNormals();
  return geo;
}

export function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, n: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

type StripOptions = {
  width: number;
  thickness: number;
  segments: number;
  /** Dirección del ancho de la cinta en cada punto (se ortogonaliza contra la tangente). */
  widthDir: (p: THREE.Vector3, t: THREE.Vector3, u: number) => THREE.Vector3;
  /** Abombado del centro de la cinta (satén que no queda plano). */
  cup?: number;
  /** Multiplicador del ancho a lo largo de la cinta (pellizcos junto al nudo). */
  taper?: (u: number) => number;
  /** Corte en V al final (largo de la muesca). */
  vcut?: number;
  /** Giro de la cinta alrededor de su tangente (radianes, por u). */
  twist?: (u: number) => number;
};

/** Cinta de satén con grosor, abombado y corte en V, a lo largo de cualquier curva. */
export function ribbonStrip(curve: THREE.Curve<THREE.Vector3>, o: StripOptions): THREE.BufferGeometry {
  const C = 5;
  const S = o.segments;
  const pos: number[] = [];
  const length = curve.getLength();
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const w = new THREE.Vector3();
  const n = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const q = new THREE.Quaternion();

  for (let i = 0; i <= S; i++) {
    const u = i / S;
    for (let c = 0; c < C; c++) {
      const across = (c / (C - 1)) * 2 - 1; // -1 … 1
      let uu = u;
      if (o.vcut && i === S) {
        // la columna central se queda atrás: muesca en V
        uu = 1 - (o.vcut / length) * (1 - Math.abs(across));
      }
      curve.getPointAt(Math.min(1, Math.max(0, uu)), p);
      curve.getTangentAt(Math.min(1, Math.max(0, uu)), t).normalize();
      w.copy(o.widthDir(p, t, uu));
      w.addScaledVector(t, -w.dot(t)).normalize();
      if (o.twist) {
        q.setFromAxisAngle(t, o.twist(uu));
        w.applyQuaternion(q);
      }
      n.crossVectors(t, w).normalize();
      const half = (o.width / 2) * (o.taper ? o.taper(uu) : 1);
      const cup = (o.cup ?? 0) * (1 - across * across);
      tmp.copy(p).addScaledVector(w, across * half).addScaledVector(n, cup);
      pos.push(tmp.x + n.x * (o.thickness / 2), tmp.y + n.y * (o.thickness / 2), tmp.z + n.z * (o.thickness / 2));
      pos.push(tmp.x - n.x * (o.thickness / 2), tmp.y - n.y * (o.thickness / 2), tmp.z - n.z * (o.thickness / 2));
    }
  }

  const top = (i: number, c: number) => (i * C + c) * 2;
  const bot = (i: number, c: number) => (i * C + c) * 2 + 1;
  const idx: number[] = [];
  for (let i = 0; i < S; i++) {
    for (let c = 0; c < C - 1; c++) {
      idx.push(top(i, c), top(i + 1, c), top(i, c + 1), top(i, c + 1), top(i + 1, c), top(i + 1, c + 1));
      idx.push(bot(i, c), bot(i, c + 1), bot(i + 1, c), bot(i, c + 1), bot(i + 1, c + 1), bot(i + 1, c));
    }
    const e = C - 1;
    idx.push(top(i, e), top(i + 1, e), bot(i, e), bot(i, e), top(i + 1, e), bot(i + 1, e));
    idx.push(top(i, 0), bot(i, 0), top(i + 1, 0), bot(i, 0), bot(i + 1, 0), top(i + 1, 0));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Ruido barato y determinista para arrugar el papel de seda. */
function crumple(x: number, z: number, s: number) {
  return (
    0.55 * Math.sin(x * 23 + s) * Math.cos(z * 19 + s * 1.3) +
    0.3 * Math.sin((x + z) * 41 + s * 2.1) +
    0.18 * Math.sin(x * 67 - z * 53 + s * 0.7) +
    0.1 * Math.cos(x * 97 + z * 89 + s * 3.3)
  );
}

type TissueOptions = {
  /** Medio ancho/fondo interior disponible y radio interior de esquina. */
  hw: number;
  hd: number;
  cornerR: number;
  floorY: number;
  /** Altura a la que llegan los bordes con la caja cerrada y abierta. */
  riseClosed: number;
  riseOpen: number;
  seed: number;
  /** Zona central (medio ancho, medio fondo) donde descansa el sobre: casi plana. */
  rest: [number, number];
};

/**
 * Papel de seda arrugado dentro de la caja. Devuelve una geometría con un morph target:
 * 0 = aplastado bajo la tapa, 1 = ahuecado cuando se abre.
 */
export function tissueGeometry(o: TissueOptions): THREE.BufferGeometry {
  const SX = 44;
  const SZ = 34;
  const make = (rise: number) => {
    const g = new THREE.PlaneGeometry(2, 2, SX, SZ);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const coreA = o.hw - o.cornerR;
    const coreB = o.hd - o.cornerR;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i);
      const v = p.getZ(i);
      const r = Math.pow(Math.pow(Math.abs(u), 5) + Math.pow(Math.abs(v), 5), 1 / 5);
      const edge = THREE.MathUtils.smoothstep(r, 0.5, 1);
      const ang = Math.atan2(v, u);
      // pliegues verticales al subir por las paredes
      const pleat = (0.5 + 0.5 * Math.sin(ang * 15 + o.seed * 2)) * 0.03 * edge;
      let x = u * o.hw;
      let z = v * o.hd;
      const shrink = 1 - pleat / Math.max(0.0001, Math.hypot(x, z));
      x *= shrink;
      z *= shrink;
      // que no se salga por las esquinas redondeadas
      const ex = Math.abs(x) - coreA;
      const ez = Math.abs(z) - coreB;
      if (ex > 0 && ez > 0) {
        const dist = Math.hypot(ex, ez);
        if (dist > o.cornerR) {
          const k = o.cornerR / dist;
          x = Math.sign(x) * (coreA + ex * k);
          z = Math.sign(z) * (coreB + ez * k);
        }
      }
      const inRest =
        1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(x) / o.rest[0], Math.abs(z) / o.rest[1]), 0.85, 1.25);
      const amp = 0.006 + 0.016 * edge;
      const n = crumple(x, z, o.seed) * amp * (1 - inRest * 0.75);
      const y = o.floorY + 0.008 + Math.max(0, n) * 0.6 + n * 0.4 + rise * Math.pow(edge, 1.6) * (1 + 0.12 * Math.sin(ang * 7 + o.seed));
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  };

  const closed = make(o.riseClosed);
  const open = make(o.riseOpen);
  closed.morphAttributes.position = [open.attributes.position];
  closed.morphAttributes.normal = [open.attributes.normal];
  open.dispose();
  return closed;
}

/** Forma de corazón centrada (para el lacre). */
export function heartShape(size: number): THREE.Shape {
  const s = size / 24;
  const sh = new THREE.Shape();
  const P = (x: number, y: number): [number, number] => [(x - 12) * s, (12 - y) * s];
  sh.moveTo(...P(12, 21));
  sh.bezierCurveTo(...P(12, 21), ...P(3, 15.6), ...P(2.4, 9.6));
  sh.bezierCurveTo(...P(2, 6.5), ...P(4, 4.5), ...P(6.8, 4.5));
  sh.bezierCurveTo(...P(9, 4.5), ...P(10.8, 5.7), ...P(12, 7.4));
  sh.bezierCurveTo(...P(13.2, 5.7), ...P(15, 4.5), ...P(17.2, 4.5));
  sh.bezierCurveTo(...P(20, 4.5), ...P(22, 6.5), ...P(21.6, 9.6));
  sh.bezierCurveTo(...P(21, 15.6), ...P(12, 21), ...P(12, 21));
  return sh;
}

/** Rectángulo de esquinas redondeadas (centrado) como Shape. */
export function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
