/**
 * Ajustes del render del paseo de Londres. Todo lo que cambia el acabado está aquí.
 * La calidad se elige sola según el dispositivo y baja si caen los fps.
 */

export type Quality = 'alta' | 'media' | 'baja';

export const RENDER = {
  /** Exposición del tone mapping (AgX). Sube si se ve oscuro en el móvil. */
  exposure: 1.15,
  /** Intensidad del entorno HDRI en los materiales (reflejos de cristal, metal, charcos). */
  envIntensity: 0.55,
  /** Píxeles por punto de pantalla: [mínimo, máximo]. */
  dpr: [1, 2] as [number, number],
};

export const LIGHTS = {
  /** Luna: luz direccional fría que hace de contorno y proyecta las sombras. */
  moonColor: '#9fb4ff',
  moonIntensity: 0.45,
  moonDirection: [-0.35, 0.55, 0.45] as [number, number, number],
  /** Relleno de ambiente (cielo / suelo). */
  fillSky: '#7d86b0',
  fillGround: '#3a2618',
  fillIntensity: 0.35,
  /** Farolas: potencia y alcance de las que tienen luz real. */
  lampIntensity: 38,
  lampDistance: 24,
  lampColor: '#ffbd73',
};

export const SHADOWS = {
  enabled: true,
  mapSize: { alta: 4096, media: 2048, baja: 1024 } as Record<Quality, number>,
  /** Lado del área cubierta por la sombra de la luna, centrada en la cámara. */
  area: 90,
  bias: -0.0004,
  normalBias: 0.04,
};

export const POST = {
  ao: { alta: true, media: true, baja: false } as Record<Quality, boolean>,
  aoRadius: 2.2,
  aoIntensity: 2.4,
  bloom: true,
  bloomIntensity: 1.05,
  bloomThreshold: 0.85,
  dof: { alta: true, media: false, baja: false } as Record<Quality, boolean>,
  dofFocus: 0.02,
  dofBokeh: 2.2,
  smaa: true,
  vignette: 0.55,
  grain: 0.05,
};

export const MATERIALS = {
  /** Resolución de las texturas procedurales (lado en píxeles). */
  texSize: { alta: 1024, media: 512, baja: 512 } as Record<Quality, number>,
  anisotropy: 8,
};

export const SCENE = {
  rain: true,
  /** Densidad de los objetos de calle (bolardos, cabinas, bancos…). */
  props: true,
};

/** Calidad inicial según el dispositivo (luego PerformanceMonitor la ajusta). */
export function initialQuality(): Quality {
  if (typeof window === 'undefined') return 'media';
  const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (mobile) return cores >= 6 ? 'media' : 'baja';
  return cores >= 8 ? 'alta' : 'media';
}

let current: Quality = initialQuality();
export const quality = () => current;
export const setQuality = (q: Quality) => {
  current = q;
};
