import { motion } from 'framer-motion';
import { useId } from 'react';

const ESTRELLAS = Array.from({ length: 34 }, (_, i) => [(i * 137.5) % 520 - 100, (i * 61.8) % 150 - 30, 0.7 + ((i * 7) % 5) * 0.22]);
// cabezas de la gente que mira el reloj; el hueco del centro es para dos
const GENTE = Array.from({ length: 34 }, (_, i) => ({ x: -166 + i * 20 + ((i * 7) % 5), y: 303 + ((i * 11) % 9), r: 8 + ((i * 5) % 3), gorro: i % 5 === 2 })).filter((p) => Math.abs(p.x - 160) > 26);
const VENTANAS = [-126, -84, -42, 0, 42, 236, 278, 320, 362, 404];

const CX = 160;
const CY = 158;
const hora = (i: number, r: number) => [CX + Math.sin((i * Math.PI) / 6) * r, CY - Math.cos((i * Math.PI) / 6) * r];

/** La Casa de Correos. En la esfera, cada uva comida ocupa el sitio de su hora. */
export function Torre({ toque, comidas, quieto }: { toque: number | null; comidas: number[]; quieto: boolean }) {
  // ids propios: si la escena está dos veces en la página, cada una usa sus degradados
  const id = useId().replace(/\W/g, '');
  const n = toque ?? 0;
  const empezado = toque !== null;
  const sonando = n >= 1 && n <= 12;
  return (
    <svg viewBox="0 0 320 346" preserveAspectRatio="xMidYMax meet" role="img" aria-label={sonando ? `Campanada ${n}. ${comidas.length} de 12 uvas` : 'El reloj de la Puerta del Sol'}>
      <defs>
        <linearGradient id={`cp-piedra${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#b77862" />
          <stop offset="0.45" stopColor="#edbd9f" />
          <stop offset="1" stopColor="#96594f" />
        </linearGradient>
        <linearGradient id={`cp-muro${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8d4a4c" />
          <stop offset="1" stopColor="#c77f62" />
        </linearGradient>
        <linearGradient id={`cp-luz${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff0bd" />
          <stop offset="1" stopColor="#ffb95e" />
        </linearGradient>
        <radialGradient id={`cp-esfera${id}`}>
          <stop offset="0" stopColor="#fffdf2" />
          <stop offset="1" stopColor="#ffe6ae" />
        </radialGradient>
        <radialGradient id={`cp-halo${id}`}>
          <stop offset="0.35" stopColor="#ffdc94" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffdc94" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`cp-uva${id}`} cx="0.36" cy="0.32">
          <stop offset="0" stopColor="#d9ee8c" />
          <stop offset="0.6" stopColor="#8fb343" />
          <stop offset="1" stopColor="#557d28" />
        </radialGradient>
      </defs>
      {/* hueco arriba para la bola */}
      <g transform="translate(0 26)">

      <g className="cp-estrellas" fill="#fff3d6">
        {ESTRELLAS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} />
        ))}
      </g>

      {/* fachada: sigue por los lados para llenar pantallas anchas */}
      <path d="M-200 216H520V330H-200z" fill={`url(#cp-muro${id})`} />
      <path d="M-200 206H520V217H-200z" fill="#e8b798" />
      <path d="M-200 217H520V221H-200z" fill="#5f3040" opacity="0.5" />
      {VENTANAS.map((x) => (
        <g key={x}>
          <path d={`M${x - 4} 236l16-8 16 8z`} fill="#e8b798" />
          <path d={`M${x} 239H${x + 24}V280H${x}z`} fill={`url(#cp-luz${id})`} />
          <path d={`M${x + 12} 239V280M${x} 255H${x + 24}`} stroke="#8d4a4c" strokeWidth="2" />
          <path d={`M${x - 5} 280H${x + 29}V284H${x - 5}z`} fill="#4a2838" />
        </g>
      ))}

      {/* torre */}
      <path d="M92 98H228V330H92z" fill={`url(#cp-piedra${id})`} />
      <path d="M92 98h9V330h-9zM219 98h9V330h-9z" fill="#fff" opacity="0.13" />
      <path d="M84 88H236V99H84zM86 216H234V226H86z" fill="#f6cfb2" />
      <path d="M86 99H234V103H86z" fill="#5f3040" opacity="0.4" />
      <path d="M140 330V262a20 20 0 0 1 40 0V330z" fill={`url(#cp-luz${id})`} />
      <path d="M160 242V330" stroke="#8d4a4c" strokeWidth="2.500" />

      {/* templete, campana y bola */}
      <path d="M124 50H196V88H124z" fill="#3a2140" />
      <path d="M160 14V-12" stroke="#e7c477" strokeWidth="3" strokeLinecap="round" />
      <motion.g key={`c${n}`} animate={sonando && !quieto ? { rotate: [0, 17, -14, 9, -5, 0] } : undefined} transition={{ duration: 1.7 }} style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }}>
        <path d="M160 53c10 0 11 9 12 15l5 7h-34l5-7c1-6 2-15 12-15z" fill="#f0c758" />
        <circle cx="160" cy="79" r="3.500" fill="#d09a3c" />
      </motion.g>
      <path d="M124 50h9v38h-9zM187 50h9v38h-9z" fill="#edbd9f" />
      <path d="M118 44H202V52H118z" fill="#f6cfb2" />
      <path d="M124 44C126 6 194 6 196 44z" fill="#5c7488" />
      <path d="M142 44C143 26 150 17 160 15" stroke="#8ea6b8" strokeWidth="2" fill="none" />
      <motion.circle cx="160" r="7.500" fill="#f3d27e" initial={false} animate={{ cy: empezado ? 11 : -14 }} transition={{ duration: quieto ? 0 : 1.6, ease: 'easeInOut' }} />

      {/* esfera */}
      <circle cx={CX} cy={CY} r="86" fill={`url(#cp-halo${id})`} />
      <circle cx={CX} cy={CY} r="55" fill="#5f3040" />
      <circle cx={CX} cy={CY} r="52" fill="#e7c477" />
      <motion.circle key={`e${n}`} cx={CX} cy={CY} r="49" fill={`url(#cp-esfera${id})`} initial={{ filter: sonando ? 'brightness(1.3)' : 'brightness(1)' }} animate={{ filter: 'brightness(1)' }} transition={{ duration: 1.2 }} />
      {Array.from({ length: 12 }, (_, k) => {
        const i = k + 1;
        const [x, y] = hora(i, 38.5);
        if (comidas.includes(k))
          return (
            <motion.g key={i} initial={quieto ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 13 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
              <circle cx={x} cy={y} r="8" fill={`url(#cp-uva${id})`} />
              <circle cx={x - 2.6} cy={y - 3} r="1.700" fill="#fff" opacity="0.85" />
            </motion.g>
          );
        if (sonando && n === i) return <circle key={i} className="cp-marca" cx={x} cy={y} r="6" fill="#c23a50" />;
        const [a, b] = [hora(i, 35), hora(i, 43)];
        return <path key={i} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} stroke="#3a1f33" strokeWidth={i % 3 ? 2 : 4} strokeLinecap="round" />;
      })}
      <path d={`M${CX} ${CY}V${CY - 18}`} stroke="#3a1f33" strokeWidth="5" strokeLinecap="round" transform={`rotate(${empezado ? 0 : -3} ${CX} ${CY})`} />
      <g transform={`translate(${CX} ${CY})`}>
        <path d="M0 0V-27" stroke="#3a1f33" strokeWidth="3.500" strokeLinecap="round" style={{ transform: `rotate(${empezado ? 0 : -24}deg)`, transformOrigin: '0 0', transition: quieto ? undefined : 'transform 1.4s cubic-bezier(0.3, 1.4, 0.5, 1)' }} />
      </g>
      <circle cx={CX} cy={CY} r="4.500" fill="#c23a50" />

      {sonando && !quieto && (
        <g key={`o${n}`} fill="none" stroke="#ffe3a4" strokeWidth="2">
          {[0, 0.18, 0.36].map((d) => (
            <motion.circle key={d} cx="160" cy="66" initial={{ r: 16, opacity: 0.7 }} animate={{ r: 130, opacity: 0 }} transition={{ duration: 1.5, delay: d, ease: 'easeOut' }} />
          ))}
        </g>
      )}

      {/* la plaza llena, de espaldas; en medio, dos que se han juntado */}
      <g fill="#1c0f2b">
        {GENTE.map((p) => (
          <g key={p.x}>
            <circle cx={p.x} cy={p.y} r={p.r} />
            <path d={`M${p.x - 15} 334c0-24 7-${329 - p.y} 15-${329 - p.y}s15 ${309 - p.y > 0 ? 5 : 3} 15 24z`} />
            {p.gorro && <path d={`M${p.x - 6} ${p.y - p.r + 3}l6-15 6 15z`} />}
          </g>
        ))}
        <circle cx="151" cy="296" r="10" />
        <circle cx="168" cy="300" r="9" />
        <path d="M130 334c0-22 9-28 20-28 6 0 8 2 10 4 2-1 5-2 9-2 11 0 19 6 19 26z" />
        <path d="M160 299c5-10 18-8 17 5l1 20h-11z" />
        <path d="M-200 318H520V340H-200z" />
      </g>
      <path d="M160 284c-7-5-9-8-9-11 0-5 6-6 9-2 3-4 9-3 9 2 0 3-2 6-9 11z" fill="#ff8fa3" />
      </g>
    </svg>
  );
}
