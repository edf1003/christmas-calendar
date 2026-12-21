/** Un Burgos de jengibre: catedral, casitas con glaseado y la casa de la que salen las galletas. */
import { Estrellitas, Nieve } from './cielo';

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
      <path d="M306 34 a18 18 0 1 0 15 29 a14 14 0 0 1 -15 -29z" fill="#fbe6bf" />
      <Catedral />
      <Casita x={6} y={330} w={56} h={60} />
      <Casita x={58} y={340} w={50} h={46} />
      <Casita x={252} y={340} w={50} h={52} />
      <Casita x={298} y={330} w={58} h={68} />
      {/* nieve del suelo */}
      <path d="M-200 318 Q80 296 180 316 T560 312 V760 H-200Z" fill="#e9eef9" />

      {/* la casa, con la puerta abierta */}
      <g>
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
      {/* camino desde la puerta */}
      <path d="M160 420 H200 L270 560 H90Z" fill="#d9c3a5" opacity="0.7" />
      <Nieve n={50} w={360} h={520} />
    </>
  );
}
