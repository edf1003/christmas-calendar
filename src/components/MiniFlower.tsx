import { useMemo } from 'react';
import { flowerGenes } from '../lib/seed';

/** Flor vectorial pequeña para las casillas abiertas. Misma fecha, misma flor. */
export function MiniFlower({ day, size = 44 }: { day: number; size?: number }) {
  const g = useMemo(() => flowerGenes(day), [day]);
  const layers = Array.from({ length: g.layers + 1 }, (_, layer) => {
    const scale = 1 - layer * 0.32;
    const offset = layer * (180 / g.petals) + g.twist;
    return Array.from({ length: g.petals }, (_, i) => ({
      key: `${layer}-${i}`,
      rotate: (360 / g.petals) * i + offset,
      rx: 50 * g.petalWidth * scale,
      ry: 50 * g.petalLength * scale * 0.55,
      cy: -50 * g.petalLength * scale * 0.5,
      fill: `hsl(${(g.hue + layer * 18) % 360} ${72 - layer * 6}% ${74 - layer * 9}%)`,
    }));
  }).flat();

  return (
    <svg className="mini-flower" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden>
      {layers.map((p) => (
        <ellipse key={p.key} cx={0} cy={p.cy} rx={p.rx} ry={p.ry} fill={p.fill} transform={`rotate(${p.rotate})`} opacity={0.92} />
      ))}
      <circle r={9} fill={`hsl(${(g.hue + 40) % 360} 80% 70%)`} />
      <circle r={4.5} fill="var(--gold)" />
    </svg>
  );
}
