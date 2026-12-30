import { useEffect, useRef } from 'react';
import { capaDeLuz, medidas, programa } from '../../../lib/webgl';
import { HORIZONTE } from './Cielo';
import { datos, N } from './ramo';

const VERT = `
layout(location=0) in vec4 a; layout(location=1) in vec3 col;
uniform vec2 R; uniform float k, agua, T; out vec3 c;
void main() {
  vec2 p = a.xy; c = col;
  if (agua > 0.) { float y0 = R.y * (1. - agua); p.y = y0 + (y0 - p.y) * .5; p.x += sin(p.y * .2 + T * 2.4) * (2. + (p.y - y0) * .04); c *= .2; }
  gl_PointSize = a.z * k;
  gl_Position = agua > 0. && p.y < R.y * (1. - agua) ? vec4(2., 2., 2., 1.) : vec4(p.x / R.x * 2. - 1., 1. - p.y / R.y * 2., 0., 1.);
}`;
const FRAG = `
in vec3 c; out vec4 o;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float n = exp(-r * r * 20.), h = exp(-r * r * 4.) * .17 * smoothstep(1., .7, r);
  o = vec4(c * (n + h) + vec3(n * .3) * max(c.r, max(c.g, c.b)), 0.);
}`;

const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
/** Lazo, tallos, hojas y estambres; después, tres tonos por paleta de flor (los del ramo de lirios, encendidos). */
const COLORES = [
  '#ff4a68', '#2f9e48', '#49bd58', '#3fae52', '#ffe08a',
  '#8f1f38', '#e23b58', '#ff8c9a',
  '#a87808', '#f2b81e', '#ffe884',
  '#2348b8', '#4478ff', '#a5c2ff',
  '#8d8780', '#d8d2c8', '#fffaf0',
  '#9c1f60', '#ec3f98', '#ffb0d8',
  '#a83e0e', '#f8742a', '#ffbc84',
  '#5a28a8', '#9458ff', '#d3b8ff',
].map(hex);

const rampa = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));
const azar = (i: number) => {
  const s = Math.sin(i * 91.7 + 4.1) * 43758.5453;
  return s - Math.floor(s);
};

const CP = Math.cos(0.42);
const SP = Math.sin(0.42);

/** Segundos: despegan en cortina, forman el ramo en capullo y después florece. */
const FORMA = 2.4;
const FLORECE = 6.6;
export const DURA_FLORECER = FLORECE + 2.6;

/**
 * El ramo de lirios hecho con drones. Los sitios salen del ramo original (scripts/drones.mjs).
 * `giro` lo mueve el dedo; con `irse` se deshace hacia arriba.
 */
export function Drones({ irse, quieto }: { irse: boolean; quieto: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sale = useRef(irse);
  sale.current = irse;

  useEffect(() => {
    const c = ref.current!;
    const gl = capaDeLuz(c);
    const pr = gl && programa(gl, VERT, FRAG);
    if (!gl || !pr) return;
    const { m, parar } = medidas(c);
    const P = new Int16Array(Uint8Array.from(atob(datos), (x) => x.charCodeAt(0)).buffer);
    const v = new Float32Array(N * 7);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    const [uR, uk, uA, uT] = ['R', 'k', 'agua', 'T'].map((n) => gl.getUniformLocation(pr, n));

    // cada dron sale de la columna que le toca según su sitio en el ramo: así no se cruzan
    const fila = new Float32Array(N);
    Array.from({ length: N }, (_, i) => i)
      .sort((a, b) => P[a * 12 + 6] - P[b * 12 + 6])
      .forEach((i, k) => (fila[i] = k / (N - 1)));

    // girar con el dedo, con un poco de inercia
    let giro = 0;
    let vel = 0;
    let dedo: number | null = null;
    const baja = (e: PointerEvent) => {
      dedo = e.clientX;
      vel = 0;
      c.setPointerCapture(e.pointerId);
    };
    const mueve = (e: PointerEvent) => {
      if (dedo === null) return;
      const d = (e.clientX - dedo) * 0.009;
      dedo = e.clientX;
      giro += d;
      vel = d * 60;
    };
    const suelta = () => (dedo = null);
    c.addEventListener('pointerdown', baja);
    c.addEventListener('pointermove', mueve);
    c.addEventListener('pointerup', suelta);
    c.addEventListener('pointercancel', suelta);

    let t = quieto ? 99 : 0;
    let fuera = 0;
    let antes = performance.now();
    let id = 0;
    const paso = (ms: number) => {
      const dt = Math.min(0.05, (ms - antes) / 1000);
      antes = ms;
      t += dt;
      if (sale.current) fuera += dt;
      const normal = quieto ? 0 : 0.26 * rampa((t - FLORECE) / 3);
      if (dedo === null) {
        vel += (normal - vel) * (1 - Math.exp(-dt * 1.6));
        giro += vel * dt;
      }
      const { W, H } = m;
      const suelo = H * (1 - HORIZONTE);
      const techo = Math.min(110, H * 0.15);
      const E = Math.min((W * 0.97) / 1.56, (suelo - techo - 40) / 1.32);
      const [ox, oy] = [W / 2, techo + 1.28 * E];
      const [cr, sr] = [Math.cos(giro), Math.sin(giro)];
      const tam = Math.max(8.5, Math.min(15, E * 0.028));
      for (let i = 0; i < N; i++) {
        const o = i * 12;
        const orden = P[o + 10] / 10000;
        const r1 = azar(i);
        const r2 = azar(i + 9999);
        // sitio en el ramo: de capullo a flor abierta, pasando por medio abierta
        const b = rampa((t - FLORECE - (P[o + 11] / 10000) * 1.1) / 1.7);
        const [k0, k1, k2] = [2 * (b - 0.5) * (b - 1), 4 * b * (1 - b), 2 * b * (b - 0.5)];
        const x3 = (P[o] * k0 + P[o + 3] * k1 + P[o + 6] * k2) / 10000;
        const y3 = (P[o + 1] * k0 + P[o + 4] * k1 + P[o + 7] * k2) / 10000;
        const z3 = (P[o + 2] * k0 + P[o + 5] * k1 + P[o + 8] * k2) / 10000;
        const hondo = x3 * sr + z3 * cr;
        const cerca = 1 + hondo * 0.24;
        const viento = quieto ? 0 : Math.sin(t * 0.9 + x3 * 3) * 0.012 * y3 * y3;
        const fx = ox + ((x3 * cr - z3 * sr) * cerca + viento) * E;
        // visto un poco desde arriba, para que las flores enseñen la cara
        const fy = oy + (y3 * CP + hondo * SP) * E;
        // despegue: una cortina de luces blancas sobre el agua
        const sube = rampa((t - r1 * 0.9) / 2.3);
        const cx = W * (0.03 + 0.94 * fila[i]) + Math.sin(t * 0.8 + r2 * 6) * 5;
        const cy = suelo - sube * (suelo - techo) * (0.08 + 0.86 * r2);
        const f = rampa((t - FORMA - orden * 1.7 - r1 * 0.35) / 2.1);
        const arco = Math.sin(f * Math.PI) * 24 * (r2 - 0.5);
        let x = cx + (fx - cx) * f + arco;
        let y = cy + (fy - cy) * f - Math.abs(arco) * 0.6;
        const col = COLORES[P[o + 9]];
        const tinte = rampa((f - 0.55) / 0.45);
        // lo de detrás se apaga: sin eso, las flores se confunden unas con otras
        let luz = (1 - f) * 0.34 * Math.min(1, sube * 6) + f * (0.6 + 0.8 * Math.max(-0.6, Math.min(0.6, hondo * 1.9)));
        luz *= 0.9 + 0.1 * Math.sin(t * 5 + r1 * 60);
        let oro = 0;
        if (fuera > 0) {
          const s = rampa((fuera - r1 * 0.5) / 1.7);
          oro = Math.min(1, s * 2.2);
          x += (x - W / 2) * s * 1.1 + (r2 - 0.5) * W * 0.5 * s;
          y -= s * H * (0.25 + 0.55 * r1);
          luz *= 1 - s;
        }
        const j = i * 7;
        v[j] = x;
        v[j + 1] = y;
        v[j + 2] = tam * (0.72 + 0.28 * cerca) * (P[o + 9] < 4 ? 0.82 : 1);
        const base = [0.72, 0.84, 1];
        for (let q = 0; q < 3; q++) {
          const n = base[q] + (col[q] - base[q]) * tinte;
          v[j + 4 + q] = (n + ([1, 0.75, 0.36][q] - n) * oro) * luz;
        }
      }
      gl.viewport(0, 0, c.width, c.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pr);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, v);
      gl.uniform2f(uR, W, H);
      gl.uniform1f(uk, m.k);
      gl.uniform1f(uT, t);
      for (const a of [0, HORIZONTE]) {
        gl.uniform1f(uA, a);
        gl.drawArrays(gl.POINTS, 0, N);
      }
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      parar();
      c.removeEventListener('pointerdown', baja);
      c.removeEventListener('pointermove', mueve);
      c.removeEventListener('pointerup', suelta);
      c.removeEventListener('pointercancel', suelta);
      gl.deleteProgram(pr);
    };
  }, [quieto]);

  return <canvas ref={ref} className="amanecer-drones" aria-hidden />;
}
