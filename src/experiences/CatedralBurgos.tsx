/**
 * Catedral de Burgos al atardecer, en clave de postal antigua (formato vertical).
 *
 * Fachada de Santa María: dos torres con sus agujas caladas de Juan de Colonia (con
 * crestería en las aristas), galería de reyes, rosetón y los tres arcos de entrada.
 * Detrás, la nave con pináculos, el cimborrio y la capilla del Condestable. Delante,
 * casitas con las ventanas encendidas y el Arlanzón reflejándolo todo.
 */

const W = 240;
const H = 300;
const BASE = 252; // línea de la orilla

// Agujas: centro, base, ancho de la base y punta
const SPIRE_BASE = 157;
const SPIRE_TOP = 88;
const SPIRES = [71, 129];
const SPIRE_HALF = 10.5;

/** Hojitas de crestería a lo largo de las dos aristas de una aguja. */
function crockets(cx: number) {
  const out: string[] = [];
  for (let y = SPIRE_BASE - 8; y > SPIRE_TOP + 6; y -= 6.5) {
    const t = (SPIRE_BASE - y) / (SPIRE_BASE - SPIRE_TOP);
    const half = SPIRE_HALF * (1 - t);
    const s = 2.4 * (1 - t * 0.5);
    out.push(`M${cx - half} ${y} l${-s} ${-s * 0.4} l${s * 0.55} ${-s * 0.9}z`);
    out.push(`M${cx + half} ${y} l${s} ${-s * 0.4} l${-s * 0.55} ${-s * 0.9}z`);
  }
  return out.join(' ');
}

/** Arco apuntado (ojival) con su base en `y`. */
const lancet = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y} V${y - h + w * 0.7} Q${x} ${y - h} ${x + w / 2} ${y - h} Q${x + w} ${y - h} ${x + w} ${y - h + w * 0.7} V${y}z`;

/** Pináculo: un pincho fino con su base. */
const pinnacle = (x: number, y: number, h: number, w = 3) => `M${x - w / 2} ${y} L${x} ${y - h} L${x + w / 2} ${y}z`;

function Cathedral() {
  const pins = [
    // esquinas de las torres
    ...[59, 83, 117, 141].map((x) => pinnacle(x, 158, 17, 3.2)),
    // nave: arbotantes con pináculos
    ...[148, 156, 196, 204].map((x) => pinnacle(x, 200, 13, 2.6)),
    // cimborrio
    ...[161, 168, 175, 182, 189].map((x, i) => pinnacle(x, 152, i === 2 ? 22 : 16, 3)),
    // capilla del Condestable
    ...[198, 205, 212, 219].map((x) => pinnacle(x, 190, 13, 2.6)),
  ].join(' ');

  const statues = Array.from({ length: 8 }, (_, i) => 86.5 + i * 3.6);

  return (
    <g>
      {/* ── detrás: nave, cimborrio, capilla del Condestable ── */}
      <g fill="url(#cb-sombra)">
        <path d="M140 252 V206 L172 196 L210 206 V252z" />
        <rect x="158" y="152" width="34" height="56" />
        <path d="M156 154 h38 l-3 -5 h-32z" />
        <rect x="195" y="190" width="27" height="62" />
        <path d="M193 192 h31 l-3 -4 h-25z" />
      </g>
      <g fill="#7a4558" opacity="0.6">
        {[162, 170, 178, 186].map((x) => (
          <path key={x} d={lancet(x, 188, 4, 22)} />
        ))}
        {[199, 207, 215].map((x) => (
          <path key={x} d={lancet(x, 222, 3.6, 18)} />
        ))}
        {[146, 154, 196, 204].map((x) => (
          <path key={x} d={lancet(x - 1.5, 238, 3, 16)} />
        ))}
      </g>
      <path d={pins} fill="url(#cb-sombra)" />

      {/* ── fachada ── */}
      <g fill="url(#cb-piedra)">
        {/* torres y cuerpo central */}
        <rect x="58" y="157" width="26" height="95" />
        <rect x="116" y="157" width="26" height="95" />
        <rect x="84" y="168" width="32" height="84" />
        {/* barandilla calada en lo alto de cada torre */}
        <rect x="56" y="154" width="30" height="4" />
        <rect x="114" y="154" width="30" height="4" />
        {/* remate del cuerpo central */}
        <rect x="83" y="165" width="34" height="4" />
      </g>
      {/* sombra lateral para dar volumen (luz desde la derecha) */}
      <g fill="#8a5a3c" opacity="0.18">
        <rect x="58" y="157" width="7" height="95" />
        <rect x="116" y="157" width="7" height="95" />
        <rect x="84" y="168" width="5" height="84" />
      </g>

      {/* agujas caladas */}
      {SPIRES.map((cx) => {
        const shape = `M${cx - SPIRE_HALF} ${SPIRE_BASE} L${cx} ${SPIRE_TOP} L${cx + SPIRE_HALF} ${SPIRE_BASE}z`;
        return (
          <g key={cx}>
            <path d={shape} fill="url(#cb-piedra)" />
            <path d={shape} fill="url(#cb-calado)" />
            {/* anillos horizontales de la aguja */}
            {[142, 127, 113, 101].map((y) => {
              const half = (SPIRE_HALF * (y - SPIRE_TOP)) / (SPIRE_BASE - SPIRE_TOP);
              return <rect key={y} x={cx - half} y={y - 1} width={half * 2} height="2" fill="url(#cb-piedra)" />;
            })}
            <path d={`M${cx} ${SPIRE_BASE} V${SPIRE_TOP}`} stroke="#8a5a3c" strokeWidth="0.6" opacity="0.5" />
            <path d={crockets(cx)} fill="url(#cb-piedra)" />
            <circle cx={cx} cy={SPIRE_TOP - 1.5} r="1.6" fill="#fbe6bf" />
          </g>
        );
      })}

      {/* detalles en relieve: impostas, ventanales, galería, rosetón y portadas */}
      <g fill="none" stroke="#8a5a3c" strokeWidth="0.7" opacity="0.65">
        <path d="M58 186 H142 M58 214 H142 M58 232 H142" />
        {/* barandillas */}
        {[58, 62, 66, 70, 74, 78, 82, 116, 120, 124, 128, 132, 136, 140].map((x) => (
          <path key={x} d={`M${x + 1} 154 v4`} />
        ))}
      </g>
      <g fill="#7a3b4c" opacity="0.7">
        {/* ventanales de las torres: dos pisos de parejas ojivales */}
        {[62, 72, 120, 130].map((x) => (
          <g key={x}>
            <path d={lancet(x, 184, 6, 20)} />
            <path d={lancet(x, 211, 6, 22)} />
          </g>
        ))}
        {/* galería de reyes */}
        {statues.map((x) => (
          <rect key={x} x={x} y="172" width="2.2" height="6" rx="1.1" />
        ))}
        {/* portadas: la central y las dos laterales */}
        <path d={lancet(91, 252, 18, 26)} />
        <path d={lancet(64, 252, 14, 18)} />
        <path d={lancet(122, 252, 14, 18)} />
      </g>
      {/* arquivoltas de las portadas */}
      <g fill="none" stroke="#fbe6bf" strokeWidth="0.8" opacity="0.7">
        <path d={lancet(88.5, 252, 23, 30)} />
        <path d={lancet(61.5, 252, 19, 21)} />
        <path d={lancet(119.5, 252, 19, 21)} />
      </g>
      {/* letrero "Pulchra es et decora" bajo la galería */}
      <path d="M87 181 h26" stroke="#7a3b4c" strokeWidth="1.2" strokeDasharray="1.4 1" opacity="0.55" />

      {/* rosetón */}
      <g transform="translate(100 199)">
        <circle r="11.5" fill="#7a3b4c" opacity="0.75" />
        <circle r="11.5" fill="none" stroke="#fbe6bf" strokeWidth="1.2" />
        <circle r="4" fill="none" stroke="#fbe6bf" strokeWidth="0.9" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return (
            <g key={i}>
              <path d={`M${Math.cos(a) * 4} ${Math.sin(a) * 4} L${Math.cos(a) * 11.5} ${Math.sin(a) * 11.5}`} stroke="#fbe6bf" strokeWidth="0.7" />
              <circle cx={Math.cos(a + Math.PI / 12) * 8.3} cy={Math.sin(a + Math.PI / 12) * 8.3} r="1.6" fill="none" stroke="#fbe6bf" strokeWidth="0.5" />
            </g>
          );
        })}
        <circle r="1.6" fill="#ffd98a" />
      </g>

      {/* pináculos de las esquinas de las torres (por delante de la barandilla) */}
      <path d={[59, 83, 117, 141].map((x) => pinnacle(x, 158, 17, 3.2)).join(' ')} fill="url(#cb-piedra)" />
    </g>
  );
}

/** Casitas de la orilla con las ventanas encendidas. */
function Houses() {
  const houses: [number, number, number][] = [
    [0, 22, 30],
    [20, 18, 22],
    [36, 16, 26],
    [150, 18, 20],
    [166, 22, 28],
    [186, 16, 22],
    [200, 20, 30],
    [218, 22, 24],
  ];
  return (
    <g>
      {houses.map(([x, w, h], i) => (
        <g key={i}>
          <path d={`M${x} ${BASE} V${BASE - h} l${w / 2} -7 l${w / 2} 7 V${BASE}z`} fill="#3a2440" />
          {[0, 1].map((r) =>
            [0, 1].map((c) => {
              const on = (i + r + c) % 3 !== 0;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={x + 4 + c * (w / 2 - 2)}
                  y={BASE - h + 5 + r * 9}
                  width="3.2"
                  height="4.2"
                  fill={on ? '#ffd27a' : '#2a1a30'}
                  opacity={on ? 0.9 : 1}
                />
              );
            }),
          )}
        </g>
      ))}
    </g>
  );
}

export function CatedralBurgos() {
  return (
    <svg className="postal-ilustracion" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="cb-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c1d4a" />
          <stop offset="0.38" stopColor="#7d3d6c" />
          <stop offset="0.68" stopColor="#d9707f" />
          <stop offset="0.86" stopColor="#f6b887" />
        </linearGradient>
        <linearGradient id="cb-piedra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e9c99a" />
          <stop offset="0.6" stopColor="#fbe6bf" />
          <stop offset="1" stopColor="#ffeccc" />
        </linearGradient>
        <linearGradient id="cb-sombra" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d7ab84" />
          <stop offset="1" stopColor="#b98764" />
        </linearGradient>
        <radialGradient id="cb-sol" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff1c9" />
          <stop offset="0.45" stopColor="#ffd59a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffb07a" stopOpacity="0" />
        </radialGradient>
        {/* el calado de las agujas: rombos por los que se ve el cielo */}
        <pattern id="cb-calado" width="4.2" height="5.2" patternUnits="userSpaceOnUse">
          <path d="M2.1 0.6 L3.6 2.6 L2.1 4.6 L0.6 2.6z" fill="#8f4f6a" opacity="0.75" />
        </pattern>
        <linearGradient id="cb-agua" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a2f55" />
          <stop offset="1" stopColor="#24183a" />
        </linearGradient>
        <clipPath id="cb-rio">
          <rect x="0" y={BASE} width={W} height={H - BASE} />
        </clipPath>
      </defs>

      <rect width={W} height={H} fill="url(#cb-cielo)" />
      {/* estrellas arriba, donde el cielo ya es de noche */}
      {[
        [22, 18],
        [60, 34],
        [112, 14],
        [150, 44],
        [196, 22],
        [226, 58],
        [178, 70],
        [36, 76],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.4 : 0.9} fill="#fff6e0" opacity={0.55 + (i % 3) * 0.15} />
      ))}
      <circle cx="196" cy="214" r="46" fill="url(#cb-sol)" />
      {/* nubes alargadas del atardecer */}
      <g fill="#f6c2a8" opacity="0.35">
        <ellipse cx="54" cy="150" rx="46" ry="3.5" />
        <ellipse cx="190" cy="170" rx="40" ry="3" />
        <ellipse cx="170" cy="120" rx="30" ry="2.5" />
      </g>
      {/* cerro del castillo */}
      <path d="M0 222 Q40 196 96 214 T200 220 T240 214 V252 H0z" fill="#6a3a58" opacity="0.65" />

      <g id="cb-ciudad">
        <Cathedral />
        <Houses />
      </g>

      {/* el Arlanzón con el reflejo */}
      <rect x="0" y={BASE} width={W} height={H - BASE} fill="url(#cb-agua)" />
      <g clipPath="url(#cb-rio)" opacity="0.28">
        <use href="#cb-ciudad" transform={`translate(0 ${BASE * 2}) scale(1 -1)`} />
      </g>
      <g stroke="#f6b887" strokeLinecap="round" opacity="0.55">
        <path d="M150 262 h52" strokeWidth="1.4" />
        <path d="M168 270 h34" strokeWidth="1.1" />
        <path d="M20 268 h40 M80 278 h30 M180 284 h26" strokeWidth="0.9" opacity="0.6" />
      </g>
      <path d={`M0 ${BASE} H${W}`} stroke="#2a1a30" strokeWidth="1.5" />
    </svg>
  );
}
