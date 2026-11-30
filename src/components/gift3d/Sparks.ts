import * as THREE from 'three';

/** Chispas doradas (puntos aditivos con destello en cruz) con un pool fijo. */
export class Sparks {
  readonly points: THREE.Points;
  private readonly max: number;
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly baseSize: Float32Array;
  private readonly size: Float32Array;
  private readonly alpha: Float32Array;
  private readonly color: Float32Array;
  private readonly material: THREE.ShaderMaterial;
  private cursor = 0;
  private readonly palette = ['#ffe3a3', '#ffd27a', '#fff6e0', '#ffb3c6', '#f7c96b'].map((c) => new THREE.Color(c));

  constructor(max = 280) {
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max).fill(1);
    this.baseSize = new Float32Array(max);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.color = new Float32Array(max * 3);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3));

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uViewportH: { value: 800 } },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 aColor;
        uniform float uViewportH;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aSize * projectionMatrix[1][1] * uViewportH * 0.5 / -mv.z;
          vAlpha = aAlpha;
          vColor = aColor;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          float core = pow(smoothstep(0.5, 0.0, d), 2.2);
          float star = max(0.0, 1.0 - abs(c.x) * 16.0) * max(0.0, 1.0 - abs(c.y) * 2.1)
                     + max(0.0, 1.0 - abs(c.y) * 16.0) * max(0.0, 1.0 - abs(c.x) * 2.1);
          float a = (core + star * 0.55) * vAlpha;
          if (a < 0.003) discard;
          gl_FragColor = vec4(vColor * (0.9 + core * 0.8), a);
        }
      `,
    });

    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
  }

  emit(
    origin: THREE.Vector3,
    count: number,
    o: { radius?: [number, number, number]; speed?: number; up?: number; life?: [number, number]; size?: [number, number] } = {},
  ) {
    const [rx, ry, rz] = o.radius ?? [0.1, 0.02, 0.1];
    const speed = o.speed ?? 0.4;
    const up = o.up ?? 0.6;
    const [l0, l1] = o.life ?? [1.0, 2.0];
    const [s0, s1] = o.size ?? [0.03, 0.07];
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random());
      this.pos[i * 3] = origin.x + Math.cos(a) * r * rx;
      this.pos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * ry;
      this.pos[i * 3 + 2] = origin.z + Math.sin(a) * r * rz;
      this.vel[i * 3] = Math.cos(a) * r * speed;
      this.vel[i * 3 + 1] = up * (0.5 + Math.random());
      this.vel[i * 3 + 2] = Math.sin(a) * r * speed;
      this.maxLife[i] = this.life[i] = l0 + Math.random() * (l1 - l0);
      this.baseSize[i] = s0 + Math.random() * (s1 - s0);
      const c = this.palette[Math.floor(Math.random() * this.palette.length)];
      this.color[i * 3] = c.r;
      this.color[i * 3 + 1] = c.g;
      this.color[i * 3 + 2] = c.b;
    }
    (this.points.geometry.attributes.aColor as THREE.BufferAttribute).needsUpdate = true;
  }

  update(dt: number, time: number, viewportH: number) {
    this.material.uniforms.uViewportH.value = viewportH;
    const drag = Math.pow(0.25, dt);
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        this.size[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const k = 1 - this.life[i] / this.maxLife[i]; // 0 → 1
      this.vel[i * 3] *= drag;
      this.vel[i * 3 + 2] *= drag;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * drag + 0.06 * dt; // flotan, no caen
      this.pos[i * 3] += this.vel[i * 3] * dt + Math.sin(time * 3 + i) * 0.0015;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 14 + i * 1.7);
      this.alpha[i] = Math.sin(Math.min(1, k) * Math.PI) * twinkle;
      this.size[i] = this.baseSize[i] * (0.6 + 0.6 * Math.sin(Math.min(1, k) * Math.PI));
    }
    const g = this.points.geometry;
    (g.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (g.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
