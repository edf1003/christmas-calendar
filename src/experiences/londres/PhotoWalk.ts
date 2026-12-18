import * as THREE from 'three';

/**
 * Visor de fotos reales a pantalla completa con WebGL:
 * - la foto cubre la pantalla y se puede recorrer arrastrando (mirar alrededor);
 * - las luces de la propia foto brillan (bloom) y titilan;
 * - llovizna, viñeta y grano de cámara;
 * - entre paradas, la cámara "camina" hacia delante y funde con la foto siguiente.
 */

const vert = /* glsl */ `
out vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const frag = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uAspA; uniform vec2 uAspB;   // (aspecto imagen, aspecto vista)
uniform vec2 uPanA; uniform vec2 uPanB;   // 0..1 en x e y
uniform float uZoomA; uniform float uZoomB;
uniform float uBlurA; uniform float uBlurB;
uniform float uMix; uniform float uTime; uniform float uRain; uniform float uReady;
uniform vec2 uRes;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec2 coverUv(vec2 uv, vec2 asp, vec2 pan, float zoom) {
  float img = asp.x, view = asp.y;
  vec2 frac = img > view ? vec2(view / img, 1.0) : vec2(1.0, img / view);
  frac /= zoom;
  vec2 origin = (1.0 - frac) * pan;
  return origin + uv * frac;
}

vec3 sampleScene(sampler2D t, vec2 uv, float blur) {
  vec3 base = textureLod(t, uv, blur).rgb;
  // halo de las luces: niveles de mipmap borrosos, solo lo que ya es brillante
  vec3 g1 = textureLod(t, uv, blur + 3.5).rgb;
  vec3 g2 = textureLod(t, uv, blur + 5.5).rgb;
  vec3 bloom = max(g1 - 0.6, 0.0) * 0.8 + max(g2 - 0.5, 0.0) * 1.1;
  // titileo de las bombillas: solo en los píxeles muy brillantes
  float lum = dot(base, vec3(0.299, 0.587, 0.114));
  float mask = smoothstep(0.72, 0.97, lum);
  vec2 cell = floor(uv * vec2(220.0, 140.0));
  float tw = 0.5 + 0.5 * sin(uTime * (1.5 + hash(cell) * 3.0) + hash(cell + 7.0) * 6.283);
  base += base * mask * (tw - 0.45) * 0.55;
  return base + bloom * vec3(1.0, 0.88, 0.72);
}

void main() {
  vec2 uv = vUv;
  vec2 ua = coverUv(uv, uAspA, uPanA, uZoomA);
  vec3 col = sampleScene(uA, ua, uBlurA);
  if (uMix > 0.0) {
    vec2 ub = coverUv(uv, uAspB, uPanB, uZoomB);
    col = mix(col, sampleScene(uB, ub, uBlurB), uMix);
  }
  col *= uReady;

  // llovizna: trazos finos inclinados que caen
  if (uRain > 0.0) {
    for (int l = 0; l < 2; l++) {
      float fl = float(l);
      vec2 p = vec2(uv.x * (70.0 + fl * 50.0) + uv.y * 3.0, uv.y * (2.2 + fl) + uTime * (1.3 + fl * 0.6));
      vec2 id = floor(p);
      float h = hash(id + fl * 13.0);
      vec2 f = fract(p);
      float streak = smoothstep(0.04, 0.0, abs(f.x - h)) * smoothstep(0.0, 0.25, f.y) * smoothstep(0.65, 0.25, f.y) * step(0.86, hash(id.yx + 3.0));
      col += vec3(0.75, 0.8, 0.9) * streak * 0.18 * uRain * (0.6 + fl * 0.4);
    }
  }

  // viñeta y grano
  vec2 c = vUv - 0.5;
  col *= 1.0 - dot(c, c) * 1.15;
  col += (hash(vUv * uRes + fract(uTime * 13.0)) - 0.5) * 0.045;
  // tono cálido nocturno y contraste suave
  col = pow(max(col, 0.0), vec3(1.04));
  outColor = vec4(col, 1.0);
}`;

export type WalkPhoto = { src: string; alt?: string; focusX: number; focusY?: number };

type Slot = { tex: THREE.Texture | null; aspect: number; pan: THREE.Vector2; zoom: number; blur: number };

export class PhotoWalk {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.Camera();
  private mat: THREE.ShaderMaterial;
  private loader = new THREE.TextureLoader();
  private cache = new Map<string, Promise<THREE.Texture>>();
  private raf = 0;
  private t0 = performance.now();
  private a: Slot = { tex: null, aspect: 1.5, pan: new THREE.Vector2(0.5, 0.5), zoom: 1.06, blur: 0 };
  private ready = 0;
  private target = new THREE.Vector2(0.5, 0.5);
  private vel = new THREE.Vector2();
  private transition: { t0: number; dur: number; next: Slot; done: () => void } | null = null;
  private placeholder: THREE.Texture;
  rain = 1;
  onError?: (src: string) => void;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const d = new Uint8Array([8, 8, 12, 255]);
    this.placeholder = new THREE.DataTexture(d, 1, 1);
    this.placeholder.needsUpdate = true;
    this.loader.setCrossOrigin('anonymous');
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: vert,
      fragmentShader: frag,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uA: { value: this.placeholder },
        uB: { value: this.placeholder },
        uAspA: { value: new THREE.Vector2(1.5, 1) },
        uAspB: { value: new THREE.Vector2(1.5, 1) },
        uPanA: { value: new THREE.Vector2(0.5, 0.5) },
        uPanB: { value: new THREE.Vector2(0.5, 0.5) },
        uZoomA: { value: 1 },
        uZoomB: { value: 1 },
        uBlurA: { value: 0 },
        uBlurB: { value: 0 },
        uMix: { value: 0 },
        uTime: { value: 0 },
        uRain: { value: 1 },
        uReady: { value: 0 },
        uRes: { value: new THREE.Vector2(1, 1) },
      },
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
    this.resize();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  load(src: string) {
    let p = this.cache.get(src);
    if (!p) {
      p = new Promise<THREE.Texture>((res, rej) => {
        this.loader.load(
          src,
          (t) => {
            t.colorSpace = THREE.NoColorSpace; // se muestra tal cual, sin conversión
            t.generateMipmaps = true;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.magFilter = THREE.LinearFilter;
            t.anisotropy = 4;
            t.needsUpdate = true;
            res(t);
          },
          undefined,
          () => {
            this.onError?.(src);
            rej(new Error(src));
          },
        );
      });
      this.cache.set(src, p);
    }
    return p;
  }

  private slotFor(tex: THREE.Texture, photo: WalkPhoto): Slot {
    const img = tex.image as { width: number; height: number };
    return { tex, aspect: img.width / img.height, pan: new THREE.Vector2(photo.focusX, photo.focusY ?? 0.5), zoom: 1.06, blur: 0 };
  }

  /** Primera foto, sin transición. */
  private loadAny(photo: WalkPhoto) {
    return this.load(photo.src).catch(() => (photo.alt ? this.load(photo.alt) : Promise.reject(new Error(photo.src))));
  }

  async show(photo: WalkPhoto) {
    const tex = await this.loadAny(photo);
    this.a = this.slotFor(tex, photo);
    this.target.copy(this.a.pan);
  }

  /** Caminar hasta la siguiente foto: zoom hacia delante y fundido. */
  async walkTo(photo: WalkPhoto, dir: 1 | -1 = 1) {
    const tex = await this.loadAny(photo).catch(() => null);
    if (!tex) return;
    const next = this.slotFor(tex, photo);
    await new Promise<void>((done) => {
      this.transition = { t0: performance.now(), dur: 1500, next, done };
      this.next = dir;
    });
  }
  private next: 1 | -1 = 1;

  /** Mirar alrededor: desplazamiento en píxeles de pantalla. */
  drag(dx: number, dy: number) {
    const s = this.visibleFrac(this.a);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const rx = 1 - s.x, ry = 1 - s.y;
    if (rx > 0.001) this.target.x = THREE.MathUtils.clamp(this.target.x - (dx / w) * (s.x / rx), 0, 1);
    if (ry > 0.001) this.target.y = THREE.MathUtils.clamp(this.target.y - (dy / h) * (s.y / ry), 0, 1);
  }
  fling(vx: number, vy: number) {
    this.vel.set(vx, vy);
  }

  private visibleFrac(sl: Slot) {
    const view = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    const f = sl.aspect > view ? new THREE.Vector2(view / sl.aspect, 1) : new THREE.Vector2(1, sl.aspect / view);
    return f.multiplyScalar(1 / sl.zoom);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.mat.uniforms.uRes.value.set(w, h);
  }

  private loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    const t = (now - this.t0) / 1000;
    const u = this.mat.uniforms;
    // inercia al soltar
    if (this.vel.lengthSq() > 0.01) {
      this.drag(this.vel.x, this.vel.y);
      this.vel.multiplyScalar(0.92);
    }
    this.a.pan.lerp(this.target, 0.12);
    // respiración: un vaivén muy lento, como sostener el móvil
    const sway = new THREE.Vector2(Math.sin(t * 0.21) * 0.004, Math.sin(t * 0.17) * 0.006);
    let zA = this.a.zoom + Math.sin(t * 0.09) * 0.01, blurA = 0, mix = 0, zB = 1, blurB = 0;
    if (this.a.tex) this.ready = Math.min(1, this.ready + 0.03);
    const tr = this.transition;
    if (tr) {
      const k = Math.min(1, (now - tr.t0) / tr.dur);
      const e = k * k * (3 - 2 * k);
      zA = this.a.zoom * (1 + 0.45 * e * (this.next > 0 ? 1 : -0.3));
      blurA = e * 2.5;
      mix = THREE.MathUtils.smoothstep(k, 0.25, 0.9);
      zB = tr.next.zoom * (1 + (this.next > 0 ? 0.18 : -0.1) * (1 - e));
      blurB = (1 - e) * 2;
      u.uB.value = tr.next.tex;
      u.uAspB.value.set(tr.next.aspect, this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight));
      u.uPanB.value.copy(tr.next.pan);
      if (k >= 1) {
        this.a = tr.next;
        this.target.copy(this.a.pan);
        this.transition = null;
        mix = 0;
        zA = this.a.zoom;
        blurA = 0;
        tr.done();
      }
    }
    const view = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight);
    u.uA.value = this.a.tex ?? this.placeholder;
    u.uAspA.value.set(this.a.aspect, view);
    u.uPanA.value.set(THREE.MathUtils.clamp(this.a.pan.x + sway.x, 0, 1), THREE.MathUtils.clamp(this.a.pan.y + sway.y, 0, 1));
    u.uZoomA.value = zA;
    u.uBlurA.value = blurA;
    u.uZoomB.value = zB;
    u.uBlurB.value = blurB;
    u.uMix.value = mix;
    u.uTime.value = t;
    u.uRain.value = this.rain;
    u.uReady.value = this.ready;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.cache.forEach((p) => p.then((t) => t.dispose()).catch(() => {}));
    this.mat.dispose();
    this.renderer.dispose();
  }
}
