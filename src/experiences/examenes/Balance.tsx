import confetti from 'canvas-confetti';
import { AnimatePresence, motion, useMotionValueEvent, useSpring } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { balance } from '../../content/experiencias';

/**
 * Día 21 (Contabilidad): una balanza de latón. El Debe (el esfuerzo del mes) la vence;
 * cada moneda del Haber que se toca cae en el otro plato y la endereza. Con la última, cuadra:
 * sello, confeti y el asiento de cierre.
 */

const PIVOT = { x: 150, y: 70 };
const ARM = 100; // media longitud del astil
const HANG = 96; // largo de las cadenas hasta el plato
const MAX_TILT = 17; // grados con todo el peso a un lado

function tick(freq: number, dur = 0.08, vol = 0.05) {
  try {
    const A = (window as unknown as { __balAudio?: AudioContext }).__balAudio ?? new AudioContext();
    (window as unknown as { __balAudio?: AudioContext }).__balAudio = A;
    const o = A.createOscillator(), g = A.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, A.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + dur);
    o.connect(g).connect(A.destination);
    o.start();
    o.stop(A.currentTime + dur);
  } catch {
    /* sin sonido */
  }
}

type Chip = { label: string; corto?: string; peso: number };

function Pan({ x, y, items, side }: { x: number; y: number; items: Chip[]; side: 'debe' | 'haber' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* cadenas */}
      <path d={`M0 0 L-46 ${HANG} M0 0 L46 ${HANG} M0 0 L0 ${HANG - 6}`} stroke="url(#bal-chain)" strokeWidth="1.3" strokeDasharray="2.2 1.2" fill="none" />
      <circle r="3.2" fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".6" />
      {/* pesas apiladas */}
      <AnimatePresence>
        {items.map((it, i) => {
          const txt = it.corto ?? it.label;
          const w = 50 + Math.min(40, txt.length * 4.2);
          const yy = HANG - 4 - (i + 1) * 16.5;
          return (
            <motion.g
              key={txt}
              initial={side === 'haber' ? { y: -90, opacity: 0 } : false}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 18 }}
            >
              <rect x={-w / 2} y={yy} width={w} height={15.5} rx={7.5} fill={side === 'debe' ? 'url(#bal-iron)' : 'url(#bal-gold)'} stroke={side === 'debe' ? '#1c1820' : '#8a6420'} strokeWidth=".7" />
              <rect x={-w / 2 + 3} y={yy + 1.6} width={w - 6} height={2.6} rx={1.3} fill="rgba(255,255,255,.22)" />
              <text x={0} y={yy + 11.2} textAnchor="middle" fontSize="10.5" fontWeight={600} fill={side === 'debe' ? '#e9e2ef' : '#4a2e08'} style={{ fontFamily: 'var(--sans)' }}>
                {txt}
              </text>
            </motion.g>
          );
        })}
      </AnimatePresence>
      {/* plato */}
      <path d={`M-50 ${HANG} Q0 ${HANG + 24} 50 ${HANG} Z`} fill="url(#bal-brass)" stroke="#6a4a1c" strokeWidth=".8" />
      <ellipse cx={0} cy={HANG} rx={50} ry={4} fill="url(#bal-rim)" stroke="#6a4a1c" strokeWidth=".6" />
      <text x={0} y={HANG + 14} textAnchor="middle" fontSize="7" letterSpacing="2" fill="#5a3c14" style={{ fontFamily: 'var(--sans)', fontWeight: 700 }}>
        {side === 'debe' ? 'DEBE' : 'HABER'}
      </text>
    </g>
  );
}

export default function Balance() {
  const total = useMemo(() => balance.debe.reduce((s, d) => s + d.peso, 0), []);
  const [placed, setPlaced] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const [angle, setAngle] = useState(-MAX_TILT);
  const rootRef = useRef<HTMLDivElement>(null);

  const haberPeso = placed.reduce((s, i) => s + balance.haber[i].peso, 0);
  const target = -MAX_TILT * ((total - haberPeso) / total);
  const spring = useSpring(-MAX_TILT, { stiffness: 55, damping: 6.5, mass: 1.1 });
  useMotionValueEvent(spring, 'change', (v) => setAngle(v));
  useEffect(() => {
    spring.set(target);
  }, [spring, target]);

  const all = placed.length === balance.haber.length;
  useEffect(() => {
    if (!all) return;
    const t = setTimeout(() => {
      setDone(true);
      tick(1318, 0.9, 0.06);
      setTimeout(() => tick(1760, 1.1, 0.045), 120);
      const r = rootRef.current?.getBoundingClientRect();
      const origin = r ? { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height * 0.35) / innerHeight } : { y: 0.5 };
      confetti({ particleCount: 110, spread: 75, startVelocity: 32, origin, colors: ['#e7c477', '#f5ead8', '#f2c4ce', '#8fb39a'], disableForReducedMotion: true });
    }, 1300);
    return () => clearTimeout(t);
  }, [all]);

  const put = (i: number) => {
    if (placed.includes(i)) return;
    setPlaced((p) => [...p, i]);
    tick(620 + placed.length * 90);
    if (navigator.vibrate) navigator.vibrate(10);
  };

  const rad = (angle * Math.PI) / 180;
  const L = { x: PIVOT.x - ARM * Math.cos(rad), y: PIVOT.y - ARM * Math.sin(rad) };
  const Rr = { x: PIVOT.x + ARM * Math.cos(rad), y: PIVOT.y + ARM * Math.sin(rad) };
  const level = Math.abs(angle) < 0.6 && all;

  return (
    <div className="bal" ref={rootRef}>
      <p className="bal-intro">{balance.intro}</p>

      <div className="bal-stage">
        <svg viewBox="-8 0 316 268" className="bal-svg" role="img" aria-label={`Balanza: ${level ? 'equilibrada' : 'inclinada hacia el Debe'}`}>
          <defs>
            <linearGradient id="bal-brass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f3d690" />
              <stop offset=".45" stopColor="#c89a46" />
              <stop offset="1" stopColor="#6e4a18" />
            </linearGradient>
            <linearGradient id="bal-brass-h" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#7a5420" />
              <stop offset=".35" stopColor="#f5dc9c" />
              <stop offset=".6" stopColor="#c89a46" />
              <stop offset="1" stopColor="#6e4a18" />
            </linearGradient>
            <linearGradient id="bal-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8a6424" />
              <stop offset=".5" stopColor="#ffe9b0" />
              <stop offset="1" stopColor="#8a6424" />
            </linearGradient>
            <linearGradient id="bal-chain" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e8c77e" />
              <stop offset="1" stopColor="#8a6424" />
            </linearGradient>
            <linearGradient id="bal-iron" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6a6270" />
              <stop offset="1" stopColor="#2e2834" />
            </linearGradient>
            <linearGradient id="bal-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe6a0" />
              <stop offset=".5" stopColor="#e7c060" />
              <stop offset="1" stopColor="#b08430" />
            </linearGradient>
            <radialGradient id="bal-glow" cx=".5" cy=".5" r=".5">
              <stop offset="0" stopColor="rgba(255,214,150,.35)" />
              <stop offset="1" stopColor="rgba(255,214,150,0)" />
            </radialGradient>
          </defs>

          {/* luz del flexo sobre la mesa */}
          <ellipse cx="150" cy="150" rx="170" ry="130" fill="url(#bal-glow)" />
          {/* sombra en la mesa */}
          <ellipse cx="150" cy="256" rx="80" ry="7" fill="rgba(0,0,0,.35)" />

          {/* peana y columna */}
          <path d="M92 256 L208 256 L194 242 L106 242 Z" fill="url(#bal-brass-h)" stroke="#5a3c14" strokeWidth=".8" />
          <rect x="112" y="234" width="76" height="9" rx="2" fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".6" />
          <rect x="145" y="76" width="10" height="160" fill="url(#bal-brass-h)" stroke="#5a3c14" strokeWidth=".6" />
          {[110, 150, 190].map((y) => (
            <rect key={y} x="141" y={y} width="18" height="5" rx="2" fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".5" />
          ))}
          {/* aguja y cuadrante */}
          <path d="M130 58 A26 26 0 0 1 170 58" stroke="#5a3c14" strokeWidth="1" fill="none" />
          {[-2, -1, 0, 1, 2].map((k) => {
            const a = (k * 12 * Math.PI) / 180;
            return <line key={k} x1={150 + Math.sin(a) * 24} y1={70 - Math.cos(a) * 24} x2={150 + Math.sin(a) * (k === 0 ? 19 : 21)} y2={70 - Math.cos(a) * (k === 0 ? 19 : 21)} stroke={k === 0 ? '#2a1a0a' : '#5a3c14'} strokeWidth={k === 0 ? 1.6 : 0.8} />;
          })}

          {/* astil (gira) */}
          <g transform={`rotate(${angle} ${PIVOT.x} ${PIVOT.y})`}>
            <line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x} y2={PIVOT.y - 22} stroke="#2a1a0a" strokeWidth="1.6" strokeLinecap="round" />
            <path d={`M${PIVOT.x - ARM} ${PIVOT.y} Q${PIVOT.x} ${PIVOT.y - 12} ${PIVOT.x + ARM} ${PIVOT.y} L${PIVOT.x + ARM} ${PIVOT.y + 4} Q${PIVOT.x} ${PIVOT.y - 4} ${PIVOT.x - ARM} ${PIVOT.y + 4} Z`} fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".8" />
            {[-1, 1].map((s) => (
              <circle key={s} cx={PIVOT.x + s * ARM} cy={PIVOT.y + 2} r="4.5" fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".6" />
            ))}
          </g>
          {/* remate */}
          <circle cx={PIVOT.x} cy={PIVOT.y} r="7" fill="url(#bal-brass)" stroke="#5a3c14" strokeWidth=".8" />
          <circle cx={PIVOT.x} cy={PIVOT.y} r="2.2" fill="#3a2408" />

          {/* platos colgando (siempre verticales) */}
          <Pan x={L.x} y={L.y} items={balance.debe} side="debe" />
          <Pan x={Rr.x} y={Rr.y} items={placed.map((i) => balance.haber[i])} side="haber" />
        </svg>

        <AnimatePresence>
          {done && (
            <motion.div className="bal-sello" initial={{ scale: 2.6, opacity: 0, rotate: -4 }} animate={{ scale: 1, opacity: 0.92, rotate: -12 }} transition={{ type: 'spring', damping: 14, stiffness: 320 }}>
              {balance.sello}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* monedas del Haber */}
      <div className="bal-coins" aria-label="Monedas del Haber">
        {balance.haber.map((h, i) => {
          const used = placed.includes(i);
          return (
            <motion.button
              key={h.label}
              type="button"
              className="bal-coin"
              disabled={used}
              onClick={() => put(i)}
              whileTap={{ scale: 0.92 }}
              animate={used ? { opacity: 0.25, scale: 0.85, y: -6 } : { opacity: 1, scale: 1, y: 0 }}
            >
              <span className="bal-coin-face" aria-hidden>
                €
              </span>
              <span>{h.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* tira de la sumadora */}
      <div className="bal-tape" aria-live="polite">
        <div className="bal-tape-l">
          <span>DEBE</span>
          <span>{total},00</span>
        </div>
        <AnimatePresence initial={false}>
          {placed.map((i) => (
            <motion.div key={i} className="bal-tape-l" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
              <span>− {balance.haber[i].label}</span>
              <span>{balance.haber[i].cinta}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="bal-tape-l bal-tape-total">
          <span>SALDO</span>
          <span>{done ? '0,00 ✓' : `${total - haberPeso},00`}</span>
        </div>
      </div>

      <AnimatePresence>
        {done && (
          <motion.article className="bal-asiento" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}>
            <header>
              <strong>{balance.asiento.titulo}</strong>
              <span>{balance.asiento.fecha}</span>
            </header>
            <div className="bal-asiento-cols">
              <div>
                <small>Debe</small>
                <span>{balance.asiento.debe}</span>
              </div>
              <div>
                <small>Haber</small>
                <span>{balance.asiento.haber}</span>
              </div>
            </div>
            <p>{balance.asiento.texto}</p>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
