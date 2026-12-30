import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { cohete } from '../../lib/sonido';
import { capaDeLuz, medidas, programa } from '../../lib/webgl';

/** Además de los cohetes sueltos: el año escrito, dos corazones y la traca final. */
export type Figura = '2027' | 'corazones' | 'traca';
export type MandoFuegos = { lanzar: (x: number, y: number, figura?: Figura) => void };

type Color = [number, number, number];
type Props = {
  className?: string;
  /** Lanza cohetes por su cuenta. */
  solo?: boolean;
  /** Altura del agua desde abajo (0–1): los fuegos se reflejan en ella. */
  agua?: number;
  /** Avisa de cada explosión, en fracción de pantalla, para que el cielo se ilumine. */
  onDestello?: (x: number, y: number, color: Color, fuerza: number) => void;
};

const ORO: Color = [1, 0.68, 0.26];
const COLORES: [Color, Color][] = [
  [[1, 0.32, 0.42], [1, 0.72, 0.38]],
  [[0.38, 0.66, 1], [0.82, 0.5, 1]],
  [[1, 0.5, 0.78], [1, 0.86, 0.72]],
  [[0.4, 1, 0.74], [0.4, 0.68, 1]],
  [[0.76, 0.48, 1], [1, 0.45, 0.66]],
  [[1, 0.8, 0.42], [1, 0.42, 0.24]],
];

/* Cada chispa se calcula entera en la tarjeta gráfica: posición con rozamiento y gravedad, y su estela
   como una cinta que recorre las posiciones de hace un instante. Así las curvas salen lisas a cualquier tamaño. */
const TRAMOS = 18;
const DATOS = 19;
const VERT = `
layout(location=0) in vec4 a; // origen, velocidad
layout(location=1) in vec4 b; // duración, roce, gravedad, sostén
layout(location=2) in vec3 c1;
layout(location=3) in vec3 c2;
layout(location=4) in vec4 d; // grosor, semilla, retraso, estela
layout(location=5) in float ch; // centelleo
uniform vec2 R; uniform float t, k, agua, T; uniform bool cabeza;
out vec3 c; out vec2 q;
vec2 pos(float s) {
  float e = (1. - exp(-b.y * s)) / b.y;
  float caer = max(0., s - b.w);
  float g = b.z * (b.w > 0. ? caer * caer * .5 : (s - e) / b.y);
  vec2 p = a.xy + a.zw * e + vec2(b.w > 0. ? sin(T * 2. + d.y * 40.) * .5 : 0., g);
  if (agua > 0.) { float y0 = R.y * (1. - agua); p.y = y0 + (y0 - p.y) * .5; p.x += sin(p.y * .22 + T * 3.) * (2. + (p.y - y0) * .035); }
  return p;
}
void main() {
  float edad = t - d.z;
  int n = cabeza ? 0 : gl_VertexID / 2;
  float u = float(n) / ${(TRAMOS - 1).toFixed(1)};
  float s = edad - u * d.w;
  gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; c = vec3(0); q = vec2(0);
  if (edad <= 0. || s > b.x) return;
  s = max(s, 0.);
  float v = s / b.x;
  float luz = smoothstep(1., .45, v) * (1. - u) * (1. - u * .5);
  float r = fract(sin(d.y * 91.7 + floor(T * 22.)) * 43758.5);
  luz *= mix(1., r > .55 ? 1.7 : .12, ch * smoothstep(.35, .6, v));
  c = mix(mix(vec3(1., .97, .9), c1, smoothstep(.0, .16, v)), c2, smoothstep(.35, .85, v)) * luz;
  vec2 p = pos(s);
  if (agua > 0.) { if (p.y < R.y * (1. - agua)) return; c *= .1; }
  if (cabeza) {
    gl_PointSize = d.x * 7. * k * (1. - v * .35);
  } else {
    vec2 g = pos(s + .012) - pos(max(0., s - .012));
    float L = length(g);
    g = L > .001 ? g / L : vec2(0., 1.);
    float lado = gl_VertexID % 2 == 0 ? -1. : 1.;
    p += vec2(-g.y, g.x) * lado * d.x * (1.25 - u * .8);
    q = vec2(lado, 0.);
  }
  gl_Position = vec4(p.x / R.x * 2. - 1., 1. - p.y / R.y * 2., 0., 1.);
}`;
const FRAG = `
in vec3 c; in vec2 q; out vec4 o; uniform bool cabeza;
void main() {
  if (cabeza) {
    float r = length(gl_PointCoord - .5) * 2.;
    float nucleo = exp(-r * r * 30.), halo = exp(-r * r * 5.) * .16 * smoothstep(1., .7, r);
    o = vec4(c * (nucleo + halo) + vec3(nucleo * .55) * max(c.r, max(c.g, c.b)), 0.);
  } else o = vec4(c * exp(-q.x * q.x * 3.2) * .62, 0.);
}`;

type Estallido = { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; t0: number; fin: number };
type Chispa = { x: number; y: number; vx: number; vy: number; dura: number; roce: number; g: number; sosten?: number; c1: Color; c2: Color; grosor?: number; retraso?: number; estela?: number; centelleo?: number };
type Aviso = { cuando: number; hacer: () => void };

/** Puntos repartidos al azar dentro de unas letras, sin rejilla: más juntos en el borde, para que se lean nítidas. */
function puntosDeTexto(texto: string) {
  const c = document.createElement('canvas');
  const [w, h] = [c.width, c.height] = [760, 260];
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = '600 270px Fraunces, Georgia, serif';
  g.textAlign = 'center';
  g.fillText(texto, w / 2, 225, w - 20);
  const d = g.getImageData(0, 0, w, h).data;
  const hay = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 128;
  const borde: [number, number][] = [];
  const dentro: [number, number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (hay(x, y)) (hay(x - 2, y) && hay(x + 2, y) && hay(x, y - 2) && hay(x, y + 2) ? dentro : borde).push([x, y]);
  const elegidos: { x: number; y: number; borde: boolean }[] = [];
  const celdas = new Map<number, [number, number][]>();
  const elegir = (lista: [number, number][], sep: number, esBorde: boolean) => {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    for (const [x, y] of lista) {
      const [cx, cy] = [Math.floor(x / 16), Math.floor(y / 16)];
      let libre = true;
      for (let a = -1; a <= 1 && libre; a++) for (let b = -1; b <= 1 && libre; b++) for (const [px, py] of celdas.get((cy + b) * 999 + cx + a) ?? []) if (Math.hypot(px - x, py - y) < sep) libre = false;
      if (!libre) continue;
      const k = cy * 999 + cx;
      celdas.set(k, [...(celdas.get(k) ?? []), [x, y]]);
      elegidos.push({ x: x / w - 0.5, y: (y - h / 2) / w, borde: esBorde });
    }
  };
  elegir(borde, 3.1, true);
  elegir(dentro, 8.5, false);
  return elegidos;
}

const azar = (a: number, b: number) => a + Math.random() * (b - a);

/** Cielo de fuegos artificiales. */
export const Fuegos = forwardRef<MandoFuegos, Props>(function Fuegos({ className, solo, agua = 0, onDestello }, mando) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lanza = useRef<MandoFuegos['lanzar']>(() => {});
  const solos = useRef(solo);
  solos.current = solo;
  const avisar = useRef(onDestello);
  avisar.current = onDestello;

  useImperativeHandle(mando, () => ({ lanzar: (x, y, f) => lanza.current(x, y, f) }));

  useEffect(() => {
    const c = ref.current!;
    const gl = capaDeLuz(c);
    const pr = gl && programa(gl, VERT, FRAG);
    if (!gl || !pr) return;
    void document.fonts.load('600 40px Fraunces', '2027');
    const { m, parar } = medidas(c);
    const u = (n: string) => gl.getUniformLocation(pr, n);
    const [uR, uk, ut, uA, uT, uC] = ['R', 'k', 't', 'agua', 'T', 'cabeza'].map(u);
    let vivos: Estallido[] = [];
    let avisos: Aviso[] = [];
    let ahora = 0;

    const soltar = (ch: Chispa[]) => {
      const f = new Float32Array(ch.length * DATOS);
      let fin = 0;
      ch.forEach((s, i) => {
        fin = Math.max(fin, (s.retraso ?? 0) + s.dura + (s.estela ?? 0.2));
        f.set([s.x, s.y, s.vx, s.vy, s.dura, s.roce, s.g, s.sosten ?? 0, ...s.c1, ...s.c2, s.grosor ?? 1.5, Math.random(), s.retraso ?? 0, s.estela ?? 0.2, s.centelleo ?? 0], i * DATOS);
      });
      const vao = gl.createVertexArray()!;
      const buf = gl.createBuffer()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
      let o = 0;
      [4, 4, 3, 3, 4, 1].forEach((n, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, DATOS * 4, o * 4);
        gl.vertexAttribDivisor(i, 1);
        o += n;
      });
      gl.bindVertexArray(null);
      vivos.push({ vao, buf, n: ch.length, t0: ahora, fin: ahora + fin });
    };
    const luego = (s: number, hacer: () => void) => avisos.push({ cuando: ahora + s, hacer });
    const fogonazo = (x: number, y: number, col: Color, fuerza = 1, suena = true) => {
      if (suena) cohete();
      avisar.current?.(x / m.W, y / m.H, col, fuerza);
      soltar([{ x, y, vx: 0, vy: 0, dura: 0.32, roce: 1, g: 0, c1: [1, 0.95, 0.85], c2: col, grosor: 16 * fuerza, estela: 0.01 }]);
    };

    /** Una esfera de chispas vista de frente: velocidades repartidas en tres dimensiones. */
    const esfera = (n: number, V: number, hacer: (vx: number, vy: number, i: number, z: number) => Chispa) =>
      Array.from({ length: n }, (_, i) => {
        const z = 1 - (2 * (i + 0.5)) / n;
        const q = Math.sqrt(1 - z * z);
        const a = i * 2.39996 + azar(-0.12, 0.12);
        const v = V * azar(0.93, 1.05);
        return hacer(Math.cos(a) * q * v, Math.sin(a) * q * v, i, z);
      });

    const estallar = (x: number, y: number, tipo = Math.floor(Math.random() * 4), esc = 1, suena = true) => {
      const V = Math.min(m.W, m.H * 0.8) * azar(0.78, 0.98) * esc;
      const [c1, c2] = COLORES[Math.floor(Math.random() * COLORES.length)];
      if (tipo === 1) {
        // sauce: oro que se descuelga despacio
        fogonazo(x, y, ORO, 1, suena);
        soltar(esfera(130, V * 0.95, (vx, vy) => ({ x, y, vx, vy: vy - 20, dura: azar(2.5, 3.5), roce: 1.9, g: 62, c1: ORO, c2: [1, 0.4, 0.12], grosor: 1.15, estela: 0.85, centelleo: Math.random() < 0.4 ? 1 : 0 })));
        return;
      }
      fogonazo(x, y, c1, 1, suena);
      if (tipo === 2) {
        // corona y corazón de otro color
        const giro = azar(0, 3);
        soltar([
          ...Array.from({ length: 64 }, (_, i) => {
            const a = (i / 64) * 6.283;
            const [px, py] = [Math.cos(a) * V, Math.sin(a) * V * 0.36];
            return { x, y, vx: px * Math.cos(giro) - py * Math.sin(giro), vy: px * Math.sin(giro) + py * Math.cos(giro), dura: azar(1.6, 1.9), roce: 1.8, g: 46, c1: c2, c2: c1, grosor: 1.7, estela: 0.26 };
          }),
          ...esfera(90, V * 0.5, (vx, vy) => ({ x, y, vx, vy, dura: azar(1.4, 1.9), roce: 1.8, g: 46, c1, c2, grosor: 1.4, estela: 0.3 })),
        ]);
        return;
      }
      soltar([
        ...esfera(tipo === 3 ? 190 : 150, V, (vx, vy) => ({ x, y, vx, vy, dura: azar(1.7, 2.4), roce: 1.75, g: 48, c1, c2, grosor: 1.5, estela: tipo === 3 ? 0.5 : 0.32, centelleo: tipo === 3 ? 1 : 0 })),
        ...esfera(50, V * 0.42, (vx, vy) => ({ x, y, vx, vy, dura: azar(1.2, 1.7), roce: 1.8, g: 48, c1: [1, 0.93, 0.8], c2, grosor: 1.3, estela: 0.2 })),
      ]);
    };

    /** Lleva cada chispa a su sitio y la deja ahí ardiendo: va soltando ascuas y al final se descuelga entera. */
    const dibujar = (x: number, y: number, puntos: { x: number; y: number; c1: Color; c2: Color; grosor: number }[], dura: number) => {
      soltar(
        Array.from({ length: 1100 }, () => {
          const p = puntos[Math.floor(Math.random() * puntos.length)];
          return { x: p.x, y: p.y, vx: azar(-9, 9), vy: azar(-6, 12), dura: azar(0.5, 1.3), roce: 1.2, g: azar(45, 95), c1: p.c1, c2: [1, 0.36, 0.12] as Color, grosor: azar(0.5, 0.95), retraso: azar(0.75, dura * 0.85), estela: 0.26, centelleo: Math.random() < 0.3 ? 1 : 0 };
        }),
      );
      soltar(
        puntos.map((p) => {
          const roce = azar(3.6, 4.4);
          return { x, y, vx: (p.x - x) * roce, vy: (p.y - y) * roce, dura: dura + azar(0, 0.9), roce, g: 70, sosten: dura * 0.62 + azar(0, 0.5), c1: p.c1, c2: p.c2, grosor: p.grosor, estela: 0.3, centelleo: 0.55 };
        }),
      );
    };

    const figuras: Record<Figura, (x: number, y: number) => void> = {
      '2027': (x, y) => {
        const A = Math.min(m.W * 0.92, 720);
        fogonazo(x, y, ORO, 1.5);
        dibujar(x, y, puntosDeTexto('2027').map((p) => ({ x: m.W / 2 + p.x * A, y: y + p.y * A, c1: p.borde ? [1, 0.8, 0.42] : [1, 0.5, 0.36], c2: p.borde ? [1, 0.74, 0.34] : [1, 0.42, 0.3], grosor: p.borde ? azar(1, 1.6) : azar(0.8, 1.6) })), 3.9);
        soltar(esfera(70, m.W * 0.9, (vx, vy) => ({ x, y, vx, vy, dura: azar(0.9, 1.4), roce: 1.8, g: 50, c1: ORO, c2: ORO, grosor: 0.9, estela: 0.3 })));
      },
      corazones: (x, y) => {
        const A = Math.min(m.W * 0.0165, 9.5);
        fogonazo(x, y, [1, 0.3, 0.45], 1.5);
        const corazon = (cx: number, cy: number, e: number, giro: number, c1: Color, c2: Color) =>
          Array.from({ length: 560 }, (_, i) => {
            const a = (i / 560) * 6.283;
            const capa = i % 5 === 0 ? azar(0.6, 0.95) : 1;
            const px = 16 * Math.sin(a) ** 3 * A * e * capa + azar(-1.7, 1.7);
            const py = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * A * e * capa + azar(-1.7, 1.7);
            return { x: cx + px * Math.cos(giro) - py * Math.sin(giro), y: cy + px * Math.sin(giro) + py * Math.cos(giro), c1, c2, grosor: capa === 1 ? azar(1, 1.8) : 1 };
          });
        dibujar(x, y, corazon(m.W / 2 - A * 9.5, y - A * 2, 0.98, -0.2, [1, 0.27, 0.42], [1, 0.45, 0.3]), 3.6);
        dibujar(x, y, corazon(m.W / 2 + A * 10.5, y + A * 4, 0.8, 0.22, [1, 0.7, 0.45], [1, 0.4, 0.5]), 3.6);
      },
      traca: (x, y) => {
        estallar(x, y, 1, 1.35);
        for (let i = 0; i < 15; i++) {
          const s = 0.35 + i * 0.27 + azar(0, 0.12);
          luego(s, () => estallar(m.W * azar(0.1, 0.9), m.H * azar(0.12, 0.46), i % 4, azar(0.55, 0.85), i % 2 === 0));
        }
        // el final: tres sauces enormes que llenan el cielo
        [0.5, 0.18, 0.82].forEach((fx, i) => luego(4.9 + i * 0.22, () => estallar(m.W * fx, m.H * (i ? 0.3 : 0.2), 1, i ? 1.15 : 1.6)));
      },
    };

    lanza.current = (x, y, figura) => {
      const sube = 0.95;
      const [x0, y0] = [x + azar(-34, 34), m.H * (1 - agua)];
      const roce = 1.5;
      const e = (1 - Math.exp(-roce * sube)) / roce;
      const [vx, vy] = [(x - x0) / e, (y - y0) / e];
      const cola = Array.from({ length: 70 }, (_, i) => {
        const s = (i / 70) * sube;
        const q = (1 - Math.exp(-roce * s)) / roce;
        return { x: x0 + vx * q, y: y0 + vy * q, vx: azar(-13, 13), vy: azar(0, 34), dura: azar(0.3, 0.8), roce: 1.5, g: 60, c1: ORO, c2: [1, 0.4, 0.15] as Color, grosor: 0.75, retraso: s, estela: 0.08 };
      });
      soltar([{ x: x0, y: y0, vx, vy, dura: sube + 0.02, roce, g: 0, c1: [1, 0.9, 0.7], c2: ORO, grosor: 1.9, estela: 0.22 }, ...cola]);
      luego(sube, () => (figura ? figuras[figura](x, y) : estallar(x, y)));
    };

    let id = 0;
    let antes = performance.now();
    let espera = 0.6;
    const paso = (t: number) => {
      // si la pestaña se para, los fuegos se paran con ella
      const dt = Math.min(0.05, (t - antes) / 1000);
      antes = t;
      ahora += dt;
      if (solos.current && (espera -= dt) < 0) {
        espera = azar(0.8, 1.8);
        lanza.current(m.W * azar(0.15, 0.85), m.H * azar(0.14, 0.42));
      }
      const tocan = avisos.filter((a) => a.cuando <= ahora);
      avisos = avisos.filter((a) => a.cuando > ahora);
      tocan.forEach((a) => a.hacer());
      vivos = vivos.filter((v) => {
        if (v.fin > ahora) return true;
        gl.deleteVertexArray(v.vao);
        gl.deleteBuffer(v.buf);
        return false;
      });
      gl.viewport(0, 0, c.width, c.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pr);
      gl.uniform2f(uR, m.W, m.H);
      gl.uniform1f(uk, m.k);
      gl.uniform1f(uT, ahora);
      for (const ref of agua ? [0, agua] : [0]) {
        gl.uniform1f(uA, ref);
        for (const v of vivos) {
          gl.bindVertexArray(v.vao);
          gl.uniform1f(ut, ahora - v.t0);
          gl.uniform1i(uC, 0);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, TRAMOS * 2, v.n);
          gl.uniform1i(uC, 1);
          gl.drawArraysInstanced(gl.POINTS, 0, 1, v.n);
        }
      }
      gl.bindVertexArray(null);
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      parar();
      lanza.current = () => {};
      vivos.forEach((v) => (gl.deleteVertexArray(v.vao), gl.deleteBuffer(v.buf)));
      gl.deleteProgram(pr);
    };
  }, [agua]);

  return <canvas ref={ref} className={className} aria-hidden />;
});
