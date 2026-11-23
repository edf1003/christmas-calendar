import { useId, useMemo } from 'react';
import { flowerGenes, rng } from '../lib/seed';

type Props = {
  /** Semilla: mismo día, misma flor. */
  day: number;
  /** 0 = capullo cerrado, 1 = flor abierta del todo. */
  progress: number;
  size?: number;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

/** Pétalo apuntando hacia arriba desde el origen. */
const petal = (L: number, W: number) =>
  `M0 0 C ${W} ${-L * 0.28}, ${W * 0.95} ${-L * 0.82}, 0 ${-L} C ${-W * 0.95} ${-L * 0.82}, ${-W} ${-L * 0.28}, 0 0 Z`;

/**
 * Flor en SVG que se abre por capas según `progress`: pétalos exteriores primero,
 * luego los del medio y los interiores, y al final los estambres. Gira y respira despacio.
 */
export function FlorQueSeAbre({ day, progress, size = 220 }: Props) {
  const id = useId().replace(/:/g, '');
  const g = useMemo(() => flowerGenes(day), [day]);
  const h = g.hue;

  const sparkles = useMemo(() => {
    const r = rng(day * 7919);
    return Array.from({ length: 9 }, (_, i) => {
      const a = r() * Math.PI * 2;
      const d = 78 + r() * 18;
      return { key: i, x: Math.cos(a) * d, y: Math.sin(a) * d, s: 2 + r() * 2.5, delay: `${(r() * 3).toFixed(2)}s` };
    });
  }, [day]);

  // Cada capa empieza a abrirse en un momento distinto
  const layers = [
    { n: g.petals + 3, L: 86, W: 28, start: 0, span: 0.55, light: 64, sat: 70, spin: 'flor-giro-lento', offset: 0 },
    { n: g.petals + 3, L: 66, W: 23, start: 0.25, span: 0.5, light: 72, sat: 76, spin: 'flor-giro-inverso', offset: 180 / (g.petals + 3) },
    { n: g.petals, L: 44, W: 17, start: 0.5, span: 0.45, light: 82, sat: 82, spin: 'flor-giro-lento', offset: 12 },
  ];

  const stamens = ease((progress - 0.75) / 0.25);
  const glow = 0.15 + 0.6 * ease(progress);

  return (
    <svg className="flor-abre" width={size} height={size} viewBox="-110 -110 220 220" aria-hidden>
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0%" stopColor={`hsl(${h} 90% 70%)`} stopOpacity="0.55" />
          <stop offset="100%" stopColor={`hsl(${h} 90% 70%)`} stopOpacity="0" />
        </radialGradient>
        {layers.map((l, i) => (
          <linearGradient key={i} id={`${id}-p${i}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={`hsl(${(h + 330) % 360} ${l.sat}% ${l.light - 28}%)`} />
            <stop offset="55%" stopColor={`hsl(${h} ${l.sat}% ${l.light - 6}%)`} />
            <stop offset="100%" stopColor={`hsl(${(h + 20) % 360} ${l.sat}% ${l.light + 8}%)`} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}-centro`}>
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="60%" stopColor="#e7c477" />
          <stop offset="100%" stopColor="#b98f3e" />
        </radialGradient>
      </defs>

      <circle r="105" fill={`url(#${id}-halo)`} opacity={glow} className="flor-halo" />

      {sparkles.map((s) => (
        <path
          key={s.key}
          className="flor-destello"
          style={{ animationDelay: s.delay }}
          transform={`translate(${s.x} ${s.y})`}
          d={`M0 ${-s.s * 2} L${s.s * 0.5} ${-s.s * 0.5} L${s.s * 2} 0 L${s.s * 0.5} ${s.s * 0.5} L0 ${s.s * 2} L${-s.s * 0.5} ${s.s * 0.5} L${-s.s * 2} 0 L${-s.s * 0.5} ${-s.s * 0.5} Z`}
          fill="#fff6dc"
          opacity={0.25 + 0.75 * ease(progress)}
        />
      ))}

      <g className="flor-respira">
        {layers.map((l, i) => {
          const o = ease((progress - l.start) / l.span);
          // cerrado: pétalos pequeños y juntos (capullo); abierto: grandes y separados
          const scale = 0.28 + 0.72 * o;
          const squeeze = 0.55 + 0.45 * o;
          const d = petal(l.L, l.W);
          return (
            <g key={i} className={l.spin}>
              {Array.from({ length: l.n }, (_, k) => (
                <path
                  key={k}
                  d={d}
                  fill={`url(#${id}-p${i})`}
                  stroke={`hsl(${h} 60% ${l.light + 14}%)`}
                  strokeOpacity="0.35"
                  strokeWidth="0.8"
                  transform={`rotate(${(360 / l.n) * k + l.offset + g.twist}) scale(${squeeze * scale} ${scale})`}
                />
              ))}
            </g>
          );
        })}

        {/* estambres */}
        <g opacity={stamens}>
          {Array.from({ length: 12 }, (_, k) => {
            const a = (k / 12) * Math.PI * 2;
            const r = 10 + 8 * stamens;
            return (
              <g key={k}>
                <line x1="0" y1="0" x2={Math.cos(a) * r} y2={Math.sin(a) * r} stroke="#f5e2a8" strokeWidth="1" strokeOpacity="0.7" />
                <circle cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="2.2" fill="#fff3c4" />
              </g>
            );
          })}
        </g>

        <circle r={6 + 5 * ease(progress)} fill={`url(#${id}-centro)`} />
      </g>
    </svg>
  );
}
