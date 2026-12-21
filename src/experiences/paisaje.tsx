/** Dibujos del mapa del día 22: un detalle por parada. Todos se colocan con (x, y) en su base. */
import { azar } from './cielo';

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

function Ventanas({ x, y, cols, filas }: Pos & { cols: number; filas: number }) {
  return (
    <g fill={luz}>
      {Array.from({ length: cols * filas }, (_, i) =>
        azar(i + x) > 0.35 ? <rect key={i} x={x + (i % cols) * 5} y={y + Math.floor(i / cols) * 7} width="2.4" height="3.4" /> : null,
      )}
    </g>
  );
}

/** Madrid: las cuatro torres. */
export function Torres({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[[-30, 46], [-13, 60], [4, 52], [21, 64]].map(([dx, h]) => (
        <g key={dx}>
          <path d={`M${dx} 0 V${-h} l11 -4 V0Z`} fill="#4b3560" />
          <Ventanas x={dx + 2} y={-h + 4} cols={2} filas={Math.floor((h - 8) / 7)} />
        </g>
      ))}
    </g>
  );
}

export function Barrio({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[[-28, 18, 22], [-8, 20, 30], [14, 16, 20]].map(([dx, w, h]) => (
        <g key={dx}>
          <path d={`M${dx} 0 V${-h} l${w / 2} -9 l${w / 2} 9 V0Z`} fill="#4b3560" />
          <path d={`M${dx - 2} ${-h} l${w / 2 + 2} -10 l${w / 2 + 2} 10`} fill="none" stroke="#e9eef7" strokeWidth="2.5" strokeLinecap="round" />
          <Ventanas x={dx + 4} y={-h + 5} cols={3} filas={2} />
        </g>
      ))}
    </g>
  );
}

/** Somosierra: montañas nevadas. */
export function Sierra({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-52 4 L-20-46 L0-18 L18-58 L54 4Z" fill="#46365e" />
      <path d="M-30-30 L-20-46 L-9-31 L-15-34 L-20-28 L-25-34ZM6-33 L18-58 L32-34 L25-38 L19-30 L13-38Z" fill="#eef2fa" />
      <Pino x={-34} y={8} s={0.7} />
      <Pino x={-16} y={12} />
      <Pino x={30} y={10} s={0.8} />
    </g>
  );
}

/** Aranda: viñas y una copa de la Ribera. */
export function Vinas({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1, 2].map((f) =>
        [-24, -8, 8, 24].map((dx) => (
          <g key={`${f}-${dx}`} transform={`translate(${dx + f * 4 - 4} ${f * 11 - 8})`}>
            <path d="M0 0 v-7" stroke="#8a6250" strokeWidth="1.5" />
            <circle cy="-8" r="4.5" fill="#4f7058" />
            <circle cx="2" cy="-5" r="1.8" fill="#a8456c" />
          </g>
        )),
      )}
      <g transform="translate(0 -30)">
        <path d="M-7-16 H7 C7-6 3-3 0-3 S-7-6-7-16Z" fill="none" stroke="#f5ead8" strokeWidth="1.2" />
        <path d="M-6.4-11 H6.4 C5.6-6 3-4 0-4 S-5.6-6-6.4-11Z" fill="#a8274c" />
        <path d="M0-3 V6 M-5 6 H5" stroke="#f5ead8" strokeWidth="1.2" />
      </g>
    </g>
  );
}

/** Lerma: el palacio ducal. */
export function Palacio({ x, y }: Pos) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-32" y="-26" width="64" height="26" fill="#6a4a6c" />
      {[-40, 30].map((dx) => (
        <g key={dx}>
          <rect x={dx} y="-36" width="11" height="36" fill="#7a5678" />
          <path d={`M${dx - 1} -36 L${dx + 5.5} -52 L${dx + 12} -36Z`} fill="#2f2547" />
        </g>
      ))}
      <path d="M-33-26 H33 L29-32 H-29Z" fill="#2f2547" />
      <Ventanas x={-26} y={-21} cols={11} filas={2} />
      <path d="M-5 0 V-8 Q0-14 5-8 V0Z" fill={luz} />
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
