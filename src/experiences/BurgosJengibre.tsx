/** Un Burgos de jengibre: catedral, casitas con glaseado y la casa de la que salen las galletas. */
import { azar, Estrellitas, Nieve } from './cielo';
import { Guirnalda } from './CocinaDecorado';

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

/** El Arco de Santa María, en versión galleta. */
function Arco() {
  return (
    <g fill={masa} stroke={borde} strokeWidth="2">
      <path d="M8 318 V222 H96 V318 H70 V286 Q52 258 34 286 V318Z" />
      {[8, 34, 60, 82].map((x) => (
        <g key={x}>
          <rect x={x} y="206" width="14" height="18" />
          <path d={`M${x - 2} 206 L${x + 7} 188 L${x + 16} 206Z`} fill={hielo} />
        </g>
      ))}
      <path d={feston(8, 224, 88, 8)} fill="none" stroke={hielo} strokeWidth="3" />
      <path d="M34 286 Q52 258 70 286" fill="none" stroke={hielo} strokeWidth="4" />
      {[16, 36, 56, 76].map((x) => (
        <path key={x} d={`M${x} 256 v-10 q6 -10 12 0 v10Z`} fill={luz} stroke={hielo} />
      ))}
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

function Muneco({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g fill="#fff" stroke="#c7d2ea" strokeWidth="1.5">
        <circle cy="-16" r="18" />
        <circle cy="-42" r="12" />
      </g>
      <path d="M-10 -34 q10 6 20 0 l1 6 q-11 6 -22 0Z M4 -30 l8 16 -7 2 -5 -16Z" fill="#d8435a" />
      <path d="M-12 -52 H12 V-55 H7 V-68 H-7 V-55 H-12Z" fill="#2a1a30" />
      <g fill="#2a1a30">
        <circle cx="-4" cy="-45" r="1.6" />
        <circle cx="4" cy="-45" r="1.6" />
        <circle cy="-18" r="2" />
        <circle cy="-9" r="2" />
      </g>
      <path d="M0 -42 l11 3 -11 2Z" fill="#e7843a" />
      <path d="M-17 -22 l-14 -12 M17 -22 l14 -12" stroke={borde} strokeWidth="2.5" strokeLinecap="round" />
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
      <path d="M306 34 a18 18 0 1 0 15 29 a14 14 0 0 1 -15 -29z" fill="#fbe6bf" />
      {/* el trineo cruza por delante de la luna */}
      <g className="trineo" fill="#1a1030">
        <path d="M0 0 q4 10 18 8 l8 -8 -8 2 q-4 -8 -10 -2Z M2 12 h24 q6 0 6 -6" stroke="#1a1030" strokeWidth="2" />
        {[40, 58, 76].map((x) => (
          <path key={x} d={`M${x} 2 q8 -6 14 0 l4 -6 3 2 -3 7 -3 1 1 7 -3 0 -3 -6 h-6 l-3 6 -3 0 2 -8Z`} />
        ))}
        <path d="M20 4 L40 3 H90" stroke="#e7a93a" strokeWidth="0.8" fill="none" />
      </g>
      {/* lomas lejanas con bosque */}
      <path d="M-200 270 Q60 214 180 262 T560 250 V400 H-200Z" fill="#8a4a74" opacity="0.6" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M${i * 24} ${258 + azar(i) * 18} l8 -22 8 22Z`} fill="#4d2a5a" />
      ))}
      <Catedral />
      <Arco />
      <Casita x={96} y={334} w={34} h={34} />
      <Casita x={240} y={334} w={38} h={42} />
      <Humo x={336} y={226} />
      <Casita x={310} y={330} w={46} h={68} />
      <Arbol x={286} y={350} />
      <Guirnalda y={112} w={116} caida={16} n={6} />
      <g transform="translate(244 0)">
        <Guirnalda y={112} w={116} caida={16} n={6} />
      </g>
      {/* nieve del suelo */}
      <path d="M-200 318 Q80 296 180 316 T560 312 V760 H-200Z" fill="#e9eef9" />

      {/* el Arlanzón helado y su puente */}
      <path d="M-200 356 Q70 338 180 358 T560 348 V378 Q300 392 180 382 T-200 390Z" fill="#9fc4e8" />
      <path d="M20 366 h30 M70 374 h22 M290 366 h34 M250 376 h20" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <Piruleta x={76} y={420} r={13} c="#3f8a64" />
      <Piruleta x={288} y={418} r={15} />

      {/* la casa, con la puerta abierta */}
      <Humo x={226} y={292} />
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
      {Array.from({ length: 10 }, (_, i) => {
        const y = 428 + i * 11;
        const half = 22 + (y - 420) * 0.5;
        return <Bolas key={i} puntos={[[180 - half - 4, y], [180 + half + 4, y]]} r={2.5 + i * 0.2} />;
      })}
      <Muneco x={32} y={470} />
      <Piruleta x={338} y={476} r={17} c="#8d6bd8" />
      <Piruleta x={312} y={500} r={11} c="#e7a93a" />
      {/* vallas de barquillo */}
      {[0, 14, 28, 42, 300, 314, 328, 342].map((x) => (
        <path key={x} d={`M${x + 4} 516 V494 l5 -6 5 6 V516Z`} fill={masa} stroke={hielo} strokeWidth="1.5" />
      ))}
      <Nieve n={70} w={360} h={520} />
    </>
  );
}
