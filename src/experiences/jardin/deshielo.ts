import * as THREE from 'three';
import { LADO, R } from './lugar';

const N = 256;

/**
 * El deshielo del jardín: un lienzo donde el dedo «pinta» calor. Lo leen la nieve (se hunde),
 * la hierba y las florecillas (crecen), todo en la tarjeta gráfica.
 */
export class Deshielo {
  readonly textura: THREE.CanvasTexture;
  readonly onda = { value: 0 };
  readonly tiempo = { value: 0 };
  readonly mascara: { value: THREE.Texture };
  private c: CanvasRenderingContext2D;

  constructor() {
    const el = document.createElement('canvas');
    el.width = el.height = N;
    this.c = el.getContext('2d')!;
    this.c.fillStyle = '#000';
    this.c.fillRect(0, 0, N, N);
    this.textura = new THREE.CanvasTexture(el);
    this.textura.flipY = false;
    this.textura.colorSpace = THREE.NoColorSpace;
    this.mascara = { value: this.textura };
  }

  /** Calienta un punto del jardín. */
  calentar(x: number, z: number, radio: number, fuerza: number) {
    const u = (x / LADO + 0.5) * N;
    const v = (z / LADO + 0.5) * N;
    const r = (radio / LADO) * N;
    const g = this.c.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, `rgba(255,255,255,${fuerza})`);
    g.addColorStop(0.45, `rgba(255,255,255,${fuerza * 0.6})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    this.c.globalCompositeOperation = 'lighter';
    this.c.fillStyle = g;
    this.c.fillRect(u - r, v - r, r * 2, r * 2);
    this.textura.needsUpdate = true;
  }

  /** Derrite un poco todo a la vez. */
  templar(fuerza: number) {
    this.c.globalCompositeOperation = 'lighter';
    this.c.fillStyle = `rgba(255,255,255,${fuerza})`;
    this.c.fillRect(0, 0, N, N);
    this.textura.needsUpdate = true;
  }

  /** Hace que lo que use este material crezca donde ya no hay nieve, y que lo mueva el viento. */
  crecer(m: THREE.Material, viento: number) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.mascara = this.mascara;
      sh.uniforms.onda = this.onda;
      sh.uniforms.tiempo = this.tiempo;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${GLSL}\nuniform float tiempo;`).replace(
        '#include <begin_vertex>',
        `vec3 transformed = position;
        vec2 sitio = instanceMatrix[3].xz;
        float brota = brote(sitio);
        transformed *= brota * brota * (3. - 2. * brota) + 1e-4;
        float soplo = sin(tiempo * 1.3 + sitio.x * .7 + sitio.y * .5) * .6 + sin(tiempo * 2.7 + sitio.x * 2.1) * .25;
        transformed.x += soplo * ${viento.toFixed(3)} * position.y * position.y;`,
      );
    };
    m.customProgramCacheKey = () => `crece${viento}`;
  }
}

/** Cuánto ha brotado un punto: dentro del jardín manda el dedo; fuera, la ola del amanecer. */
export const GLSL = `
  uniform sampler2D mascara; uniform float onda;
  float brote(vec2 q){
    float d = length(q);
    float ola = smoothstep(0., 3., onda - d);
    float dedo = d < ${R.toFixed(2)} ? smoothstep(.45, .95, texture2D(mascara, q / ${LADO.toFixed(2)} + .5).r) : 0.;
    return max(ola, dedo);
  }`;

export const RUIDO = `
  float hz(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
  float rz(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f);
    return mix(mix(hz(i), hz(i+vec2(1,0)), f.x), mix(hz(i+vec2(0,1)), hz(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 q){ return rz(q)*.5 + rz(q*2.03+7.)*.27 + rz(q*4.1+3.)*.15 + rz(q*8.2)*.08; }`;
