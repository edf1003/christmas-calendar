import { useEffect, useMemo, useRef, useState } from 'react';
import { rng } from '../lib/seed';

/**
 * Atmósfera de invernadero de noche detrás del sobre: cristalera tenue en el fondo,
 * una guirnalda de farolillos cálidos y estrellas que titilan. Todo decorativo.
 */
export function GreenhouseAtmosphere() {
  const stars = useMemo(() => {
    const r = rng(903);
    return Array.from({ length: 26 }, (_, i) => ({
      key: i,
      left: `${Math.round(r() * 100)}%`,
      top: `${Math.round(r() * 60)}%`,
      size: 1 + Math.round(r() * 2),
      delay: `${(r() * 6).toFixed(2)}s`,
      duration: `${(2.6 + r() * 3).toFixed(2)}s`,
    }));
  }, []);

  // La guirnalda se dibuja en píxeles reales (sin estirar el SVG): las bombillas siempre son
  // redondas y, en pantallas anchas, la cuerda cuelga en varios tramos en vez de uno enorme.
  const garlandRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 400 : window.innerWidth));
  useEffect(() => {
    const el = garlandRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const garland = useMemo(() => {
    const r = rng(704);
    const top = 14;
    const spans = Math.max(1, Math.round(width / 440));
    const spanW = width / spans;
    const sag = Math.min(58, Math.max(28, spanW * 0.12));
    const perSpan = Math.max(4, Math.round(spanW / 62));
    // cada tramo es una curva cuadrática colgando entre dos ganchos
    const point = (x0: number, t: number) => ({ x: x0 + spanW * t, y: top + 4 * sag * t * (1 - t) });
    let d = `M0,${top}`;
    const bulbs: { key: string; x: number; y: number; hue: number; delay: string; duration: string }[] = [];
    for (let s = 0; s < spans; s++) {
      const x0 = s * spanW;
      d += ` Q${(x0 + spanW / 2).toFixed(1)},${(top + sag * 2).toFixed(1)} ${(x0 + spanW).toFixed(1)},${top}`;
      for (let i = 1; i <= perSpan; i++) {
        const t = i / (perSpan + 1);
        const p = point(x0, t);
        bulbs.push({
          key: `${s}-${i}`,
          x: p.x,
          y: p.y + 5,
          hue: 34 + Math.round(r() * 26),
          delay: `${(r() * 4).toFixed(2)}s`,
          duration: `${(2.6 + r() * 2.4).toFixed(2)}s`,
        });
      }
    }
    return { d, bulbs, height: Math.ceil(top + sag + 24), hooks: Array.from({ length: spans + 1 }, (_, i) => i * spanW), top };
  }, [width]);

  return (
    <div className="greenhouse-atmo" aria-hidden>
      <div className="greenhouse-stars">
        {stars.map((s) => (
          <span
            key={s.key}
            className="greenhouse-star"
            style={{ left: s.left, top: s.top, width: s.size, height: s.size, animationDelay: s.delay, animationDuration: s.duration }}
          />
        ))}
      </div>
      <div ref={garlandRef} className="greenhouse-garland" style={{ height: garland.height }}>
        <svg width={width} height={garland.height} viewBox={`0 0 ${width} ${garland.height}`}>
          <path d={garland.d} fill="none" stroke="rgba(245, 234, 216, 0.24)" strokeWidth="1.2" />
          {garland.hooks.map((x) => (
            <circle key={x} cx={x} cy={garland.top} r="2" fill="rgba(245, 234, 216, 0.35)" />
          ))}
          {garland.bulbs.map((b) => (
            <g key={b.key} className="greenhouse-bulb" style={{ animationDelay: b.delay, animationDuration: b.duration }}>
              <line x1={b.x} y1={b.y - 5} x2={b.x} y2={b.y - 2} stroke="rgba(245, 234, 216, 0.3)" strokeWidth="1" />
              <circle cx={b.x} cy={b.y + 2} r="9" fill={`hsl(${b.hue} 90% 70%)`} opacity="0.32" />
              <circle cx={b.x} cy={b.y + 2} r="3" fill={`hsl(${b.hue} 95% 82%)`} />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
