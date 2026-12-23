import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { config } from '../../content/config';
import { alliYAqui } from '../../content/prorroga';
import { enZona, nowMs, zonaMovil, type MadridNow } from '../../lib/clock';

const R = 84;
const DORMIDA = (h: number) => h < 8 || h >= 23.5;
const ciudades: Record<string, string> = { Sydney: 'Sídney', Shanghai: 'Pekín', Adelaide: 'Adelaida', Hobart: 'Hobart', Singapore: 'Singapur', Dubai: 'Dubái', Doha: 'Doha', Hong_Kong: 'Hong Kong' };
const ciudad = (z: string) => {
  const s = z.split('/').pop()!;
  return ciudades[s] ?? s.replace(/_/g, ' ');
};
const utc = (n: MadridNow) => Date.UTC(n.year, n.month - 1, n.day, 0, n.minutes) / 60_000;
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function Persona({ ella, dormido }: { ella?: boolean; dormido: boolean }) {
  const piel = '#f2c6a8';
  const pelo = ella ? '#5a3422' : '#1f1411';
  return (
    <g>
      {/* de pie en el suelo, y=0 */}
      <g className="mini" data-dormido={dormido || undefined}>
        <path d="M-5 -1v-13M5 -1v-13" stroke={ella ? piel : '#34335a'} strokeWidth="6" strokeLinecap="round" />
        <path d="M-9 -1h6M3 -1h6" stroke={ella ? '#d8435a' : '#85533a'} strokeWidth="4.500" strokeLinecap="round" />
        {ella && <path d="M-13 -50C-16 -34 -15 -28 -12 -25H12C15 -28 16 -34 13 -50Z" fill={pelo} />}
        <path d={ella ? 'M-7 -36H7L13 -11H-13Z' : 'M-10 -36Q0 -40 10 -36L11 -13H-11Z'} fill={ella ? '#ffe2a6' : '#4d5788'} />
        <path d={ella ? 'M-7 -33L-14 -20' : 'M-9 -33L-14 -19'} stroke={ella ? piel : '#4d5788'} strokeWidth="5.500" strokeLinecap="round" />
        <path className="mini-saluda" d={ella ? 'M7 -33L16 -43' : 'M9 -33L18 -43'} stroke={ella ? piel : '#4d5788'} strokeWidth="5.500" strokeLinecap="round" />
        {!ella && <path d="M-7 -37.500H7" stroke="#d23f56" strokeWidth="6" strokeLinecap="round" />}
        <circle cy="-48" r="11.500" fill={piel} />
        <path d={ella ? 'M-12 -46C-13 -62 13 -62 12 -46C9 -53 2 -56 -2 -56C-7 -55 -11 -51 -12 -46Z' : 'M-12 -48C-13 -62 -4 -65 3 -62C11 -63 13 -55 12 -48C9 -53 4 -55 -3 -54C-8 -54 -11 -52 -12 -48Z'} fill={pelo} />
        {dormido ? (
          <path d="M-7 -47q2.500 2.200 5 0M2 -47q2.500 2.200 5 0" stroke="#2a1812" strokeWidth="1.500" fill="none" strokeLinecap="round" />
        ) : (
          <>
            <circle cx="-4.500" cy="-47" r="1.700" fill="#2a1812" />
            <circle cx="4.500" cy="-47" r="1.700" fill="#2a1812" />
            <path d="M-3.500 -42.500q3.500 3 7 0" stroke="#a8464e" strokeWidth="1.500" fill="none" strokeLinecap="round" />
          </>
        )}
        <circle cx="-7.500" cy="-43.500" r="2" fill="#ee9486" opacity="0.6" />
        <circle cx="7.500" cy="-43.500" r="2" fill="#ee9486" opacity="0.6" />
      </g>
      {dormido && (
        <g className="mini-zzz" fill="#dfe6ff" fontFamily="Fraunces, serif" fontWeight="600">
          <text x="15" y="-56" fontSize="11">z</text>
          <text x="22" y="-65" fontSize="14">z</text>
          <text x="31" y="-76" fontSize="17">z</text>
        </g>
      )}
    </g>
  );
}

/** Día 27: un planeta pequeño con los dos encima. El sol gira según la hora de verdad. */
export default function AlliYAqui() {
  const [ms, setMs] = useState(nowMs);
  const [mueve, setMueve] = useState(0);
  const [vuelta, setVuelta] = useState(false);
  const quieto = useReducedMotion();

  useEffect(() => {
    const id = window.setInterval(() => setMs(nowMs()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  const fecha = new Date(ms + mueve * 3_600_000);
  const kike = enZona(fecha, config.timeZone);
  const emma = enZona(fecha, zonaMovil());
  const dif = (utc(emma) - utc(kike)) / 60;
  const juntos = dif === 0;
  const hk = kike.minutes / 60;
  const he = emma.minutes / 60;
  // Kike está arriba (0°). Cada hora de diferencia son 15° de planeta.
  const sitioE = juntos ? 22 : dif * 15;
  const sitioK = juntos ? -22 : 0;
  const sol = (12 - hk) * 15;
  const [dk, de] = [DORMIDA(hk), DORMIDA(he)];
  const llamar = !dk && !de;
  const texto = alliYAqui.kike.find((k) => hk < k.hasta)!.texto;
  const giro = vuelta ? 180 : 0;
  const muelle = quieto ? { duration: 0 } : { type: 'spring' as const, stiffness: 42, damping: 11 };

  return (
    <div className="planeta">
      <div className="planeta-cielo">
        <svg viewBox="0 0 380 380" role="img" aria-label={`En ${ciudad(zonaMovil())} son las ${hhmm(emma.minutes)}; en Madrid, las ${hhmm(kike.minutes)}`}>
          <defs>
            <radialGradient id="pl-mar" cx="0.36" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#5d9fd6" />
              <stop offset="1" stopColor="#2c5a9e" />
            </radialGradient>
            <radialGradient id="pl-sol">
              <stop offset="0" stopColor="#fff6d2" />
              <stop offset="0.3" stopColor="#ffd977" />
              <stop offset="0.34" stopColor="#ffcf60" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ffb84a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pl-noche" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0a0f30" stopOpacity="0" />
              <stop offset="0.16" stopColor="#0a0f30" stopOpacity="0.62" />
              <stop offset="1" stopColor="#0a0f30" stopOpacity="0.8" />
            </linearGradient>
            <clipPath id="pl-bola">
              <circle r={R} />
            </clipPath>
          </defs>
          {[[-150, -120], [-166, 30], [-120, 140], [150, -140], [168, 60], [96, 166], [-60, -176], [40, 178], [176, -30], [-172, -50]].map(([x, y], i) => (
            <circle key={i} cx={x + 190} cy={y + 190} r={i % 3 ? 1.300 : 2} fill="#fff" className="pl-estrella" style={{ animationDelay: `${i * 0.37}s` }} />
          ))}
          <circle cx="190" cy="190" r="172" fill="none" stroke="rgba(245,234,216,0.13)" strokeDasharray="2 7" />
          <motion.g initial={false} animate={{ rotate: giro }} transition={muelle} style={{ transformBox: 'view-box', transformOrigin: '50% 50%' }}>
            <g transform="translate(190 190)">
            {/* sol y luna en su órbita */}
            <g transform={`rotate(${sol})`}>
              <circle cy="-162" r="46" fill="url(#pl-sol)" />
              <g transform="translate(0 162)">
                <circle r="11" fill="#e8ecff" />
                <circle cx="-3" cy="-3" r="2.500" fill="#c3cbec" />
                <circle cx="4" cy="3" r="1.800" fill="#c3cbec" />
              </g>
            </g>
            <circle r={R + 7} fill="rgba(140, 190, 255, 0.13)" />
            <circle r={R} fill="url(#pl-mar)" />
            <g clipPath="url(#pl-bola)">
              <path d="M-40 -92C-20 -70 20 -66 44 -86L50 -100H-50ZM-10 -58c14-6 34 2 30 14s-24 8-32 2-10-12 2-16zM-78 -20c18-8 34 6 26 22s-30 14-38 2zM40 6c18-10 40 0 44 18s-26 24-38 14-20-24-6-32zM-34 46c12-10 34-6 34 8s-22 18-32 10-10-12-2-18zM-24 92c10-22 44-24 62-8l10 20h-80z" fill="#7dbf8a" />
              <g transform={`rotate(${sol})`}>
                <rect x={-R - 2} y="-10" width={R * 2 + 4} height={R + 14} fill="url(#pl-noche)" />
              </g>
            </g>
            {/* hilo entre los dos, por fuera del planeta */}
            {!juntos && llamar && (
              <path
                className="pl-hilo"
                d={`M0 ${-R - 62}A${R + 62} ${R + 62} 0 0 ${dif > 0 ? 1 : 0} ${Math.sin((sitioE * Math.PI) / 180) * (R + 62)} ${-Math.cos((sitioE * Math.PI) / 180) * (R + 62)}`}
              />
            )}
            <g transform={`rotate(${sitioK}) translate(0 ${-R})`}>
              <Persona dormido={dk} />
            </g>
            <g transform={`rotate(${sitioE}) translate(0 ${-R})`}>
              <Persona ella dormido={de} />
            </g>
            </g>
          </motion.g>
        </svg>
      </div>

      <div className="planeta-relojes">
        <div>
          <small>Tú · {juntos ? 'Aquí' : ciudad(zonaMovil())}</small>
          <strong>{hhmm(emma.minutes)}</strong>
        </div>
        <div>
          <small>Kike · Madrid</small>
          <strong>{hhmm(kike.minutes)}</strong>
        </div>
      </div>
      <p className="planeta-kike">{texto}</p>

      <label className="planeta-mando">
        <span>{juntos ? alliYAqui.juntos : 'Mueve el sol y busca un hueco'}</span>
        <input type="range" min={-12} max={12} step={0.25} value={mueve} onChange={(e) => setMueve(+e.target.value)} aria-valuetext={`${hhmm(emma.minutes)} para ti, ${hhmm(kike.minutes)} para Kike`} />
      </label>
      <p className="planeta-llamar" data-si={llamar || undefined}>
        {llamar ? alliYAqui.buena : alliYAqui.mala}
      </p>
      <div className="planeta-botones">
        <button type="button" className="btn btn-gold" onClick={() => setVuelta((v) => !v)}>
          Dar la vuelta al mundo
        </button>
        {mueve !== 0 && (
          <button type="button" className="btn btn-ghost" onClick={() => setMueve(0)}>
            Ahora
          </button>
        )}
      </div>
      <p className="planeta-pie">{juntos ? '' : vuelta ? 'Visto desde allí, el que está boca abajo soy yo.' : 'Visto desde aquí, la que está boca abajo eres tú.'}</p>
    </div>
  );
}
