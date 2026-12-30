import { useEffect, useRef, type RefObject } from 'react';

/** Altura del horizonte, desde abajo. La misma que usa `--horizonte` en prorroga.css. */
export const HORIZONTE = 0.24;
/** Ancho máximo del dibujo de la bahía y sitio del arco del puente dentro de él. */
const BAHIA = 720;
const ARCO = 0.6175;

const VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

// P va de 0 (medianoche) a 1 (sol fuera)
const FRAG = `
precision highp float;
uniform vec2 R; uniform float T, P, SX; uniform vec3 FP, FC;
const float H = ${HORIZONTE};

float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
vec3 tres(vec3 a, vec3 b, vec3 c, float y) { return mix(mix(a, b, smoothstep(0., .42, y)), c, smoothstep(.3, 1., y)); }

vec2 sol() { return vec2(SX, H + mix(-.12, .165, smoothstep(.5, 1., P))); }

vec3 cielo(vec2 p, float asp, float disco) {
  float y = clamp((p.y - H) / (1. - H), 0., 1.);
  vec3 noche = tres(vec3(.15, .13, .33), vec3(.055, .06, .2), vec3(.012, .018, .075), y);
  vec3 alba = tres(vec3(.93, .43, .36), vec3(.4, .2, .43), vec3(.055, .075, .25), y);
  vec3 dia = tres(vec3(1., .74, .43), vec3(.76, .39, .47), vec3(.17, .23, .5), y);
  vec3 c = mix(mix(noche, alba, smoothstep(.05, .55, P)), dia, smoothstep(.55, 1., P));
  vec2 d = (p - sol()) * vec2(asp, 1.);
  float r = length(d);
  float s = smoothstep(.3, 1., P);
  c += vec3(1., .5, .2) * exp(-r * 5.5) * .55 * s;
  // nubes tumbadas, encendidas por debajo
  float q = fbm(vec2(p.x * asp * 2.4 + T * .012, p.y * 8.5 - T * .004));
  float nube = smoothstep(.47, .78, q) * smoothstep(.02, .16, y) * smoothstep(.95, .35, y);
  vec3 luz = mix(vec3(.1, .09, .23), mix(vec3(.9, .4, .42), vec3(1., .7, .5), smoothstep(.5, 1., P)), smoothstep(.1, .6, P) * exp(-r * .9));
  c = mix(c, luz, nube * .55);
  // fogonazo de los fuegos: ilumina el aire y, sobre todo, las nubes
  float fd = length((p - FP.xy) * vec2(asp, 1.));
  c += FC * FP.z * exp(-fd * 4.2) * (.16 + nube * .4);
  c = mix(c, vec3(1., .93, .74), smoothstep(.054, .05, r) * step(.3, P) * disco);
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / R;
  float asp = R.x / R.y;
  vec3 c;
  if (uv.y > H) {
    c = cielo(uv, asp, 1.);
    vec2 g = gl_FragCoord.xy / R.y * 95.;
    vec2 k = floor(g);
    float a = h(k);
    vec2 o = fract(g) - .5 - (vec2(h(k + 3.1), h(k + 8.7)) - .5) * .7;
    float e = step(.93, a) * smoothstep(.13, .0, length(o)) * (.55 + .45 * sin(T * (1. + a * 2.) + a * 90.));
    c += e * smoothstep(H, H + .25, uv.y) * max(0., 1. - P * 1.7) * vec3(1., .95, .85);
  } else {
    float f = (H - uv.y) / H;
    float ola = n(vec2(uv.x * asp * 26. / (.35 + f), f * 46. - T * .75)) - .5;
    c = cielo(vec2(uv.x + ola * .05 * (.3 + f), H + (H - uv.y) * 1.7 + ola * .035), asp, 0.) * mix(.78, .42, f);
    float dx = abs(uv.x - SX) * asp;
    float br = n(vec2(uv.x * asp * 42. / (.35 + f), f * 70. - T * 1.2));
    c += vec3(1., .72, .42) * smoothstep(.56, .84, br) * exp(-dx * (13. - f * 7.)) * smoothstep(.45, .95, P) * .95;
    c += vec3(.4, .42, .7) * smoothstep(.72, .95, br) * .13;
  }
  c += (h(gl_FragCoord.xy + fract(T)) - .5) / 160.;
  gl_FragColor = vec4(c, 1.);
}`;

/** Cielo y mar de la noche al amanecer. `meta` es hasta dónde ha llegado la luz: el cielo va hacia ahí despacio. */
export type Destello = { x: number; y: number; fuerza: number; color: [number, number, number] };

export function Cielo({ meta, destello, quieto }: { meta: RefObject<number>; destello: RefObject<Destello>; quieto: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!;
    const gl = c.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) {
      c.dataset.plano = '';
      return;
    }
    const pieza = (tipo: number, src: string) => {
      const s = gl.createShader(tipo)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, pieza(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, pieza(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      console.warn('Cielo', gl.getProgramInfoLog(pr));
      c.style.visibility = 'hidden';
      return;
    }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(pr, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    const u = (k: string) => gl.getUniformLocation(pr, k);
    const [uR, uT, uP, uS, uFP, uFC] = ['R', 'T', 'P', 'SX', 'FP', 'FC'].map(u);
    const medir = () => {
      const k = Math.min(1.25, window.devicePixelRatio || 1);
      c.width = Math.round(c.clientWidth * k);
      c.height = Math.round(c.clientHeight * k);
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(uR, c.width, c.height);
      const w = c.clientWidth || 1;
      gl.uniform1f(uS, 0.5 + ((ARCO - 0.5) * Math.min(w, BAHIA)) / w);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    let p = meta.current ?? 0;
    let antes = performance.now();
    let id = 0;
    const paso = (t: number) => {
      const dt = Math.min(0.1, (t - antes) / 1000);
      antes = t;
      const m = meta.current ?? 0;
      p = quieto ? m : p + (m - p) * (1 - Math.exp(-dt * 0.9));
      gl.uniform1f(uT, quieto ? 0 : t / 1000);
      gl.uniform1f(uP, p);
      const f = destello.current;
      if (f) {
        f.fuerza *= Math.exp(-dt * 3.2);
        gl.uniform3f(uFP, f.x, 1 - f.y, f.fuerza);
        gl.uniform3f(uFC, ...f.color);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [meta, destello, quieto]);

  return <canvas ref={ref} className="amanecer-cielo" aria-hidden />;
}

/** La ópera y el puente: el lado del mundo desde el que ella estrena el año. */
export function Bahia() {
  return (
    <svg className="amanecer-bahia" viewBox="0 0 400 72" preserveAspectRatio="xMidYMax meet" aria-hidden>
      <g transform="translate(0 -18)">
        <path d="M150 88C190 20 304 20 344 88M150 88C196 44 298 44 344 88" fill="none" stroke="#0d0b24" strokeWidth="3.500" />
        <path d="M176 84V60M188 84V53M200 84V46M212 84V41M224 84V37M236 84V35M247 84V34M258 84V35M270 84V37M282 84V41M294 84V46M306 84V53M318 84V60" stroke="#0d0b24" strokeWidth="1.500" />
        <path d="M137 58h12v32h-12zM345 58h12v32h-12zM120 81H400v4H120zM357 78h43v12h-43z" fill="#0d0b24" />
        <path d="M14 90C20 62 40 42 62 35C53 54 54 74 64 90zM48 90C54 58 76 36 102 29C90 52 90 74 100 90zM88 90C92 66 108 50 128 45C119 62 119 78 126 90z" fill="#15112f" />
        <path d="M0 84H132V90H0z" fill="#0d0b24" />
      </g>
    </svg>
  );
}
