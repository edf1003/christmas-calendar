import { useId, useMemo } from 'react';
import { flowerGenes, jitterSet, petalPath } from '../lib/seed';

/**
 * Flor vectorial pequeña para las casillas abiertas. Misma fecha, misma flor.
 * Inclinada y con los pétalos de delante más grandes y claros que los de atrás,
 * para que no se vea como una flor fotografiada desde arriba.
 */
export function MiniFlower({ day, size = 44 }: { day: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const g = useMemo(() => flowerGenes(day), [day]);
  const j = useMemo(() => jitterSet(day * 101 + 7), [day]);
  const pick = (i: number) => j[i % j.length];
  // Cada flor se inclina un poco distinto: nunca mirando directamente al espectador.
  const tilt = (pick(44) - 0.5) * 18;

  const layers = [
    { L: 50 * g.petalLength, W: 50 * g.petalWidth, light: 56, sat: 72, offset: 0, base: 0 },
    { L: 50 * g.petalLength * 0.64, W: 50 * g.petalWidth * 0.78, light: 76, sat: 60, offset: 180 / g.petals + g.twist * 0.4, base: 20 },
  ];

  const ordered = layers
    .flatMap((l, li) =>
      Array.from({ length: g.petals }, (_, i) => {
        const angle = (360 / g.petals) * i + l.offset;
        const rad = (angle * Math.PI) / 180;
        // 0 = detrás (arriba), 1 = delante (abajo, hacia quien mira): da profundidad real.
        const facing = (1 - Math.cos(rad)) / 2;
        const wob = (pick(l.base + i) - 0.5) * 9;
        const jsc = 0.92 + pick(l.base + i + 6) * 0.16;
        return { li, i, angle: angle + wob, facing, scale: jsc * (0.74 + 0.38 * facing) };
      }),
    )
    .sort((a, b) => a.facing - b.facing);

  return (
    <svg className="mini-flower" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
      <defs>
        {layers.map((l, li) => (
          <linearGradient key={li} id={`${id}-l${li}`} x1="0" y1="1" x2="0.2" y2="0">
            <stop offset="0%" stopColor={`hsl(${(g.hue + 332) % 360} ${l.sat}% ${Math.max(16, l.light - 30)}%)`} />
            <stop offset="48%" stopColor={`hsl(${g.hue} ${l.sat}% ${l.light}%)`} />
            <stop offset="100%" stopColor={`hsl(${(g.hue + 22) % 360} ${Math.max(20, l.sat - 18)}% ${Math.min(97, l.light + 20)}%)`} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}-center`} cx="38%" cy="32%">
          <stop offset="0%" stopColor="#fffaea" />
          <stop offset="45%" stopColor="#f3cd75" />
          <stop offset="100%" stopColor="#b3812e" />
        </radialGradient>
      </defs>

      <g transform={`rotate(${tilt.toFixed(1)}) scale(1, 0.8)`}>
        <ellipse cx={0} cy={29} rx={20} ry={5.5} fill="#000" opacity={0.16} />

        {ordered.map(({ li, i, angle, facing, scale }) => (
          <path
            key={`${li}-${i}`}
            d={petalPath(layers[li].L, layers[li].W)}
            fill={`url(#${id}-l${li})`}
            stroke={`hsl(${(g.hue + 332) % 360} 45% ${Math.max(12, layers[li].light - 38)}%)`}
            strokeOpacity="0.28"
            strokeWidth="0.6"
            opacity={0.72 + 0.28 * facing}
            style={{ filter: `brightness(${(0.76 + 0.32 * facing).toFixed(2)})` }}
            transform={`rotate(${angle.toFixed(1)}) scale(${scale.toFixed(2)})`}
          />
        ))}

        <g opacity={0.9} transform="translate(0, 2.5)">
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2 + g.twist * 0.1;
            const r = 4.2 + pick(30 + i) * 1.6;
            return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={0.9} fill="#fff4cf" />;
          })}
        </g>
        <circle cy={2.5} r={6.2} fill={`url(#${id}-center)`} stroke="rgba(120, 80, 20, 0.35)" strokeWidth="0.4" />
      </g>
    </svg>
  );
}
