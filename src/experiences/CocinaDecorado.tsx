/** Decorados de la cocina del día 23: el fondo de la mesa y el horno. */
import { azar, Nieve } from './cielo';

const gominolas = ['#d8435a', '#3f8a64', '#e7a93a', '#8d6bd8', '#f2c4ce'];
const hielo = '#fffaf0';
const colores = (i: number) => gominolas[i % gominolas.length];

/** Guirnalda de bombillas entre dos puntos, con un poco de caída. */
export function Guirnalda({ y, w, caida = 18, n = 14 }: { y: number; w: number; caida?: number; n?: number }) {
  return (
    <g>
      <path d={`M0 ${y} Q${w / 2} ${y + caida * 2} ${w} ${y}`} fill="none" stroke="#2f5a4c" strokeWidth="2" />
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        const py = y + 4 * t * (1 - t) * caida;
        return (
          <g key={i} className="titila" style={{ animationDelay: `${azar(i) * 3}s` }}>
            <circle cx={t * w} cy={py + 6} r="9" fill={colores(i)} opacity="0.25" />
            <ellipse cx={t * w} cy={py + 6} rx="3.5" ry="5" fill={colores(i)} />
            <rect x={t * w - 2} y={py - 1} width="4" height="4" fill="#4a3040" />
          </g>
        );
      })}
    </g>
  );
}

function Tarro({ x, y, semilla }: { x: number; y: number; semilla: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-16" y="-40" width="32" height="40" rx="8" fill="#dff1f5" opacity="0.35" stroke={hielo} strokeWidth="1.5" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={-10 + (i % 4) * 7 + azar(i + semilla) * 2} cy={-6 - Math.floor(i / 4) * 7} r="4" fill={colores(i + semilla)} />
      ))}
      <rect x="-13" y="-47" width="26" height="8" rx="3" fill="#b56a32" />
    </g>
  );
}

export function FondoCocina() {
  return (
    <svg className="cocina-fondo" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {/* pared de azulejos */}
      <rect width="360" height="400" fill="#7d3f52" />
      <g stroke="#f5ead8" strokeWidth="1" opacity="0.12">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${i * 33} 0 V300 M0 ${i * 28} H360`} />
        ))}
      </g>
      {/* ventana con la noche nevada */}
      <g transform="translate(14 52)">
        <rect width="92" height="112" rx="8" fill="#1d1a44" stroke="#c98d54" strokeWidth="7" />
        <path d="M4 112 V82 l14-12 14 12 V70 l6-28 6 28 V84 h8 V70 l6-28 6 28 V86 l12-10 12 10 V112Z" fill="#0f0c26" />
        <g fill="#ffd27a">
          <rect x="14" y="88" width="5" height="6" />
          <rect x="49" y="94" width="5" height="6" />
          <rect x="72" y="92" width="5" height="6" />
        </g>
        <circle cx="72" cy="22" r="9" fill="#fbe6bf" />
        <Nieve n={22} w={88} h={108} />
        <path d="M46 0 V112 M0 56 H92" stroke="#c98d54" strokeWidth="4" />
        <path d="M-2 2 q22 8 10 50 l-14 6Z M94 2 q-22 8 -10 50 l14 6Z" fill="#d8435a" />
      </g>
      {/* estantería con un tarro y una taza */}
      <Tarro x={318} y={132} semilla={1} />
      <rect x="284" y="132" width="70" height="8" rx="3" fill="#c98d54" />
      <g transform="translate(298 122)">
        <path d="M-9 -10 h18 v13 q0 7 -9 7 t-9 -7Z" fill="#3f8a64" />
        <path d="M9 -6 q9 1 0 10" fill="none" stroke="#3f8a64" strokeWidth="3" />
      </g>
      <Guirnalda y={-6} w={250} caida={16} n={7} />
      {/* encimera de madera */}
      <rect y="300" width="360" height="100" fill="#a8693a" />
      <rect y="296" width="360" height="9" fill="#c98d54" />
      <g stroke="#7c4824" strokeWidth="1.5" opacity="0.5" fill="none">
        <path d="M0 330 Q90 322 180 332 T360 326 M0 364 Q100 372 200 360 T360 368" />
      </g>
      {/* rodillo */}
      <g transform="translate(44 362) rotate(-14)">
        <rect x="-44" y="-5" width="88" height="10" rx="5" fill="#8c5a30" />
        <rect x="-28" y="-12" width="56" height="24" rx="9" fill="#e3b878" />
        <path d="M-22 -5 H22" stroke={hielo} strokeWidth="2" opacity="0.6" />
      </g>
      {/* manga pastelera y un cortador */}
      <g transform="translate(318 330) rotate(38)">
        <path d="M-12 -28 H12 L3 20 H-3Z" fill={hielo} />
        <path d="M-3 20 H3 L0 30Z" fill="#bfaeb6" />
        <path d="M-9 -16 H9" stroke="#d8435a" strokeWidth="4" />
      </g>
      <path d="M42 262 l7 14 15 2 -11 11 3 15 -14 -7 -14 7 3 -15 -11 -11 15 -2Z" fill="none" stroke="#f5ead8" strokeWidth="3" strokeLinejoin="round" />
      {/* bandeja donde se decora, un poco torcida */}
      <g transform="rotate(-2.5 180 200)">
      <ellipse cx="180" cy="352" rx="112" ry="20" fill="#000" opacity="0.2" />
      <rect x="72" y="42" width="216" height="312" rx="24" fill="#cfc6c9" />
      <rect x="80" y="50" width="200" height="296" rx="18" fill="#f3e3cc" />
      <g fill="#d8435a" opacity="0.08">
        {Array.from({ length: 4 }, (_, i) => (
          <g key={i}>
            <rect x={98 + i * 46} y="50" width="23" height="296" />
            <rect x="80" y={70 + i * 70} width="200" height="35" />
          </g>
        ))}
      </g>
      </g>
    </svg>
  );
}

export function Horno({ children }: { children: React.ReactNode }) {
  return (
    <div className="horno">
      <div className="horno-mandos" aria-hidden>
        <i />
        <span>180°</span>
        <i />
      </div>
      <div className="horno-cristal">
        {children}
        <div className="horno-resistencia" aria-hidden />
      </div>
      <div className="horno-tirador" aria-hidden />
    </div>
  );
}
