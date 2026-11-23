import { useMemo } from 'react';
import { rng } from '../lib/seed';

/** Corazones que suben despacio de fondo. Decorativo: no recibe toques. */
export function FloatingHearts({ count = 14, seed = 7 }: { count?: number; seed?: number }) {
  const hearts = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, (_, i) => ({
      key: i,
      left: `${Math.round(r() * 96)}%`,
      size: 10 + Math.round(r() * 16),
      delay: `${(r() * 10).toFixed(2)}s`,
      duration: `${(9 + r() * 8).toFixed(2)}s`,
      drift: `${Math.round((r() - 0.5) * 60)}px`,
      hue: ['#ff8fa3', '#f2c4ce', '#e7c477', '#ffb3c6'][i % 4],
    }));
  }, [count, seed]);

  return (
    <div className="floating-hearts" aria-hidden>
      {hearts.map((h) => (
        <svg
          key={h.key}
          viewBox="0 0 24 24"
          style={{
            left: h.left,
            width: h.size,
            height: h.size,
            fill: h.hue,
            animationDelay: h.delay,
            animationDuration: h.duration,
            ['--drift' as string]: h.drift,
          }}
        >
          <path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.3 2.9 4.5 6.6 4.5c2.2 0 3.6 1.2 4.4 2.5.8-1.3 2.2-2.5 4.4-2.5 3.7 0 5.8 3.8 4.2 7.3C19.5 16.4 12 21 12 21z" />
        </svg>
      ))}
    </div>
  );
}
