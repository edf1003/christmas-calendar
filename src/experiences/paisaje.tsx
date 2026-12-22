/** Dibujos de la portada del día 22. Se colocan con (x, y) en su base. */

type Pos = { x: number; y: number };
const luz = '#ffd27a';

export function Pino({ x, y, s = 1 }: Pos & { s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-1.5" y="-4" width="3" height="5" fill="#4a3040" />
      <path d="M0-30 L8-18 H4 L11-9 H6 L13-2 H-13 L-6-9 H-11 L-4-18 H-8Z" fill="#2f5a4c" />
      <path d="M0-30 L8-18 L3-20 L0-17 L-3-20 L-8-18Z" fill="#dfe9f2" opacity="0.85" />
    </g>
  );
}

/** Burgos: la catedral, con sus dos agujas. */
export function Catedral({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="-22" rx="46" ry="42" fill="url(#vj-halo)" />
      <g fill="#f3d9ae">
        <path d="M-24 0 V-34 H-10 V0ZM10 0 V-34 H24 V0ZM-10 0 V-28 H10 V0Z" />
        <path d="M-24-34 L-17-64 L-10-34ZM10-34 L17-64 L24-34Z" />
        <path d="M-27 0 V-20 L-25.5-27 L-24-20 V0ZM24 0 V-20 L25.5-27 L27-20 V0ZM-3-28 L0-38 L3-28Z" />
      </g>
      <g fill="#7a3b4c">
        <circle cy="-18" r="5" />
        <path d="M-5 0 V-6 Q0-12 5-6 V0ZM-20 0 V-5 Q-17-9-14-5 V0ZM14 0 V-5 Q17-9 20-5 V0ZM-19-22 V-28 Q-17-31-15-28 V-22ZM15-22 V-28 Q17-31 19-28 V-22Z" />
      </g>
      <circle cy="-18" r="1.8" fill={luz} />
    </g>
  );
}
