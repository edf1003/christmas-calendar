/** Un Burgos de jengibre: catedral, casitas con glaseado y la casa de la que salen las galletas. */
import { azar, Estrellitas, Nieve } from './cielo';

const masa = '#b56a32';
const borde = '#8c4b1f';
const hielo = '#fffaf0';
const luz = '#ffd27a';
const gominolas = ['#d8435a', '#3f8a64', '#e7a93a', '#8d6bd8'];

/** Festón de glaseado que cuelga de un alero horizontal. */
const feston = (x: number, y: number, w: number, n: number) =>
  `M${x} ${y} ` + Array.from({ length: n }, () => `q${w / n / 2} 9 ${w / n} 0`).join(' ');

function Bolas({ puntos, r = 3.5 }: { puntos: [number, number][]; r?: number }) {
  return (
    <>
      {puntos.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={gominolas[i % 4]} stroke={hielo} strokeWidth="1" />
      ))}
    </>
  );
}

function Casita({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <path d={`M${x} ${y} V${y - h} L${x + w / 2} ${y - h - w * 0.45} L${x + w} ${y - h} V${y}Z`} fill={masa} stroke={borde} strokeWidth="2" />
      <path d={`M${x - 4} ${y - h + 2} L${x + w / 2} ${y - h - w * 0.45 - 3} L${x + w + 4} ${y - h + 2}`} fill="none" stroke={hielo} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {[0.18, 0.6].map((k) => (
        <rect key={k} x={x + w * k} y={y - h + 14} width={w * 0.22} height={w * 0.26} rx="2" fill={luz} stroke={hielo} strokeWidth="2" />
      ))}
    </g>
  );
}

/** Árbol piruleta. */
function Piruleta({ x, y, r = 16, c = '#d8435a' }: { x: number; y: number; r?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-2" y={-r * 2.2} width="4" height={r * 2.2} fill={hielo} />
      <g transform={`translate(0 ${-r * 2.4})`}>
        <circle r={r} fill={c} />
        <path d={`M0 0 q${r * 0.3} ${-r * 0.3} ${r * 0.1} ${-r * 0.4} q${-r * 0.6} 0 ${-r * 0.5} ${r * 0.5} q${r * 0.2} ${r * 0.6} ${r * 0.8} ${r * 0.3} q${r * 0.6} ${-r * 0.5} ${r * 0.2} ${-r * 1.1}`} fill="none" stroke={hielo} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </g>
  );
}

function Arbol({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-7" y="-14" width="14" height="14" fill={borde} />
      {[[-12, 40, 40], [-36, 32, 38], [-60, 23, 36]].map(([base, ancho, alto]) => (
        <g key={base}>
          <path d={`M${-ancho} ${base} L0 ${base - alto} L${ancho} ${base}Z`} fill="#2f7a56" />
          <path d={feston(-ancho, base - 1, ancho * 2, 5)} fill="none" stroke={hielo} strokeWidth="2.5" />
        </g>
      ))}
      <Bolas puntos={[[-18, -20], [14, -26], [0, -38], [-12, -48], [12, -52], [-4, -70], [24, -18]]} />
      <path d="M0 -108 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1Z" fill={luz} stroke={hielo} strokeWidth="1" />
    </g>
  );
}

function Humo({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 6} y={y} width="12" height="20" fill={borde} />
      <rect x={x - 8} y={y - 3} width="16" height="6" rx="3" fill={hielo} />
      {[0, 1, 2].map((i) => (
        <circle key={i} className="humo" style={{ animationDelay: `${i * 1.3}s` }} cx={x} cy={y - 8} r={4 + i} fill="#fff" />
      ))}
    </g>
  );
}

function Catedral() {
  return (
    <g stroke={borde} strokeWidth="2" fill={masa}>
      <path d="M112 310 V180 H148 V310ZM212 310 V180 H248 V310ZM148 310 V205 H212 V310Z" />
      <path d="M112 180 L130 82 L148 180ZM212 180 L230 82 L248 180Z" />
      <path d="M148 205 L180 178 L212 205Z" />
      {/* glaseado */}
      <g fill="none" stroke={hielo} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M112 180 L130 82 L148 180M212 180 L230 82 L248 180M148 205 L180 178 L212 205" />
        <path d={feston(112, 180, 36, 4)} />
        <path d={feston(212, 180, 36, 4)} />
        <path d={feston(148, 208, 64, 6)} />
        <path d="M122 160 L138 140 M122 140 L138 160 M222 160 L238 140 M222 140 L238 160" strokeWidth="1.5" />
        <path d="M121 236 V218 Q130 205 139 218 V236ZM221 236 V218 Q230 205 239 218 V236Z" fill={luz} />
        <path d="M166 310 V286 Q180 265 194 286 V310" fill={borde} />
      </g>
      <circle cx="180" cy="242" r="18" fill={luz} stroke={hielo} strokeWidth="4" />
      <path d="M180 224 V260 M162 242 H198 M167 229 L193 255 M193 229 L167 255" stroke={hielo} strokeWidth="2" />
      {/* pináculos, ventanitas y puntos de glaseado */}
      {[112, 148, 212, 248].map((x) => (
        <path key={x} d={`M${x - 4} 182 L${x} 158 L${x + 4} 182Z`} stroke={hielo} strokeWidth="1.5" />
      ))}
      {[154, 167, 180, 193, 206].map((x) => (
        <path key={x} d={`M${x - 4} 274 v-10 q4 -8 8 0 v10Z`} fill={luz} stroke={hielo} strokeWidth="1.5" />
      ))}
      {[122, 138, 222, 238].map((x) => (
        <path key={x} d={`M${x - 4} 292 v-16 q4 -8 8 0 v16Z`} fill={luz} stroke={hielo} strokeWidth="1.5" />
      ))}
      <g fill={hielo} stroke="none">
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={118 + (i % 9) * 15.5} cy={i < 9 ? 254 : 188} r="1.8" />
        ))}
      </g>
      <Bolas puntos={[[130, 80], [230, 80], [180, 176]]} r={5} />
    </g>
  );
}

export function BurgosJengibre() {
  return (
    <>
      <defs>
        <linearGradient id="bj-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#151238" />
          <stop offset="0.6" stopColor="#5a2c5c" />
          <stop offset="1" stopColor="#c9677a" />
        </linearGradient>
      </defs>
      <rect x="-200" y="-200" width="760" height="760" fill="url(#bj-cielo)" />
      <Estrellitas n={60} w={360} h={200} />
      <path d="M54 52 a20 20 0 1 0 17 32 a16 16 0 0 1 -17 -32z" fill="#fbe6bf" />
      {/* lomas lejanas con un poco de bosque */}
      <path d="M-200 292 Q40 232 150 280 T560 236 V400 H-200Z" fill="#8a4a74" opacity="0.6" />
      {[8, 30, 46, 92, 322, 346].map((x, i) => (
        <path key={x} d={`M${x} ${272 + azar(i) * 20} l9 ${-20 - azar(i + 4) * 14} 9 ${20 + azar(i + 4) * 14}Z`} fill="#4d2a5a" />
      ))}
      <g transform="translate(62 -4)">
        <Catedral />
      </g>
      <Casita x={14} y={326} w={38} h={32} />
      <Casita x={316} y={338} w={34} h={50} />
      {/* nieve del suelo */}
      <path d="M-200 322 Q70 296 190 320 T560 306 V760 H-200Z" fill="#e9eef9" />

      {/* el Arlanzón helado y su puente */}
      <path d="M-200 356 Q70 338 180 358 T560 348 V378 Q300 392 180 382 T-200 390Z" fill="#9fc4e8" />
      <path d="M20 366 h30 M70 374 h22 M290 366 h34 M250 376 h20" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <Arbol x={306} y={440} />

      {/* la casa, con la puerta abierta */}
      <g transform="translate(-68 4)">
        <Humo x={226} y={292} />
        <path d="M110 420 V340 L180 282 L250 340 V420Z" fill={masa} stroke={borde} strokeWidth="3" />
        <path d="M98 346 L180 278 L262 346" fill="none" stroke={hielo} strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <Bolas puntos={[[122, 327], [144, 308], [166, 290], [194, 290], [216, 308], [238, 327]]} r={4.5} />
        <circle cx="180" cy="326" r="11" fill={luz} stroke={hielo} strokeWidth="3" />
        {[122, 216].map((x) => (
          <g key={x} stroke={hielo} strokeWidth="3">
            <rect x={x} y="362" width="22" height="24" rx="3" fill={luz} />
            <path d={`M${x + 11} 362 v24 M${x} 374 h22`} />
          </g>
        ))}
        <path d="M156 420 V370 Q180 340 204 370 V420Z" fill="#ffe3a3" stroke={hielo} strokeWidth="4" />
        {/* bastones de caramelo */}
        {[[102, 1], [258, -1]].map(([x, s]) => (
          <g key={x} fill="none" strokeLinecap="round" strokeWidth="7">
            <path d={`M${x} 420 V372 q0 -12 ${10 * s} -10`} stroke={hielo} />
            <path d={`M${x} 420 V372 q0 -12 ${10 * s} -10`} stroke="#d8435a" strokeDasharray="6 9" />
          </g>
        ))}
      </g>
      {/* camino desde la puerta, haciendo curva */}
      <path d="M92 424 H132 C140 462 260 470 300 560 H130 C130 492 92 474 92 424Z" fill="#d9c3a5" opacity="0.7" />
      <Piruleta x={30} y={468} r={14} c="#3f8a64" />
      <Nieve n={45} w={360} h={520} />
    </>
  );
}
