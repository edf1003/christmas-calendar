import confetti from 'canvas-confetti';

/**
 * Celebraciones visuales (confeti y corazones). Todo es visual: en iPhone la web no puede vibrar.
 * Se desactivan solas si el móvil tiene activado "reducir movimiento".
 */

const palette = ['#f2c4ce', '#e7c477', '#f7a8b8', '#c9a7eb', '#a8d8c8', '#fbe3a1', '#ff8fa3'];
const heartColors = ['#ff6b8a', '#ff8fa3', '#f2c4ce', '#e7c477', '#ffb3c6'];

const heart = confetti.shapeFromPath({
  path: 'M12 21s-7.5-4.6-9.6-9.2C.8 8.3 2.9 4.5 6.6 4.5c2.2 0 3.6 1.2 4.4 2.5.8-1.3 2.2-2.5 4.4-2.5 3.7 0 5.8 3.8 4.2 7.3C19.5 16.4 12 21 12 21z',
});

const petal = confetti.shapeFromPath({
  path: 'M12 2C6 6 4 13 12 22C20 13 18 6 12 2Z',
});

type Origin = { x: number; y: number };

/** Centro de un elemento en coordenadas normalizadas (0–1) de la pantalla. */
export function originOf(el: Element | null | undefined): Origin {
  if (!el) return { x: 0.5, y: 0.5 };
  const r = el.getBoundingClientRect();
  return { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
}

const base = { disableForReducedMotion: true, zIndex: 100 } as const;

/** Confeti con algún corazón: al abrir una puerta por primera vez. */
export function burst(origin: Origin) {
  confetti({ ...base, origin, particleCount: 60, spread: 70, startVelocity: 28, scalar: 0.9, ticks: 160, colors: palette });
  confetti({ ...base, origin, particleCount: 10, spread: 60, startVelocity: 22, scalar: 1.4, ticks: 200, shapes: [heart], colors: heartColors });
}

/** Lluvia de corazones: sello del sobre, vales canjeados. */
export function hearts(origin: Origin) {
  confetti({
    ...base,
    origin,
    particleCount: 26,
    spread: 100,
    startVelocity: 26,
    gravity: 0.7,
    scalar: 1.6,
    ticks: 220,
    shapes: [heart],
    colors: heartColors,
  });
}

/** Lluvia de pétalos: cuando el sobre se abre del todo. */
export function bloom(origin: Origin) {
  confetti({ ...base, origin, particleCount: 46, spread: 130, startVelocity: 30, gravity: 0.5, scalar: 1.3, ticks: 280, shapes: [petal], colors: palette });
  confetti({ ...base, origin, particleCount: 16, spread: 100, startVelocity: 22, gravity: 0.45, scalar: 1.7, ticks: 300, shapes: [heart], colors: heartColors });
}

/** Gran final del día 24: unos segundos de confeti y corazones desde los dos lados. */
export function grandFinale(durationMs = 3500) {
  const end = Date.now() + durationMs;
  const frame = () => {
    confetti({ ...base, particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: palette });
    confetti({ ...base, particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: palette });
    if (Math.random() < 0.35) {
      confetti({
        ...base,
        particleCount: 2,
        angle: 90,
        spread: 120,
        startVelocity: 35,
        scalar: 1.8,
        origin: { x: Math.random(), y: 0.9 },
        shapes: [heart],
        colors: heartColors,
      });
    }
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 160, spread: 120, startVelocity: 45, origin: { x: 0.5, y: 0.55 }, colors: palette });
    confetti({ ...base, particleCount: 30, spread: 140, startVelocity: 38, scalar: 2, origin: { x: 0.5, y: 0.55 }, shapes: [heart], colors: heartColors });
  }, 400);
}
