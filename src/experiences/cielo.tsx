/** Piezas de cielo nocturno que comparten el mapa (día 22) y la constelación (día 23). */

/** Pseudoaleatorio estable: el cielo sale siempre igual. */
export const azar = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

export function Estrellitas({ n, w, h }: { n: number; w: number; h: number }) {
  return (
    <g fill="#fff6e0" pointerEvents="none">
      {Array.from({ length: n }, (_, i) => (
        <circle
          key={i}
          className={i % 4 === 0 ? 'titila' : undefined}
          style={{ animationDelay: `${azar(i + 7) * 3}s` }}
          cx={azar(i * 3 + 1) * w}
          cy={azar(i * 3 + 2) * h}
          r={0.4 + azar(i * 3 + 3) * 0.9}
          opacity={0.25 + azar(i + 11) * 0.6}
        />
      ))}
    </g>
  );
}

export function Nieve({ n, w, h }: { n: number; w: number; h: number }) {
  return (
    <g fill="#fff" pointerEvents="none">
      {Array.from({ length: n }, (_, i) => (
        <circle
          key={i}
          className="copo"
          style={{ animationDelay: `${-azar(i + 3) * 12}s`, animationDuration: `${9 + azar(i + 5) * 8}s`, ['--caida' as string]: `${h + 10}px` }}
          cx={azar(i * 5 + 1) * w}
          cy={-5}
          r={0.8 + azar(i * 5 + 2) * 1.4}
          opacity={0.25 + azar(i + 9) * 0.4}
        />
      ))}
    </g>
  );
}
