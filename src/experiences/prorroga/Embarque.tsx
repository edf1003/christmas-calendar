import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { destino, embarque, escala, origen } from '../../content/prorroga';
import { rasgar, tic } from '../../lib/sonido';
import { rng } from '../../lib/seed';
import { useStored } from '../../lib/storage';
import { Polaroid } from './Polaroid';
import { puntosTierra, vector } from './tierra';

/** Milisegundos: despegue, cada tramo y la parada en la escala. */
const SALE = 700;
const TRAMOS = [5400, 4800];
const PARADA = 2800;
const PUNTOS = [origen, escala, destino].map((p) => vector(p.lat, p.lon));
const suave = (x: number) => x * x * (3 - 2 * x);
const c01 = (x: number) => Math.min(1, Math.max(0, x));

/** Punto `k` (0–1) del tramo `n`, por el círculo máximo. */
function ruta(n: number, k: number): [number, number, number] {
  const [a, b] = [PUNTOS[n], PUNTOS[n + 1]];
  const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
  const [p, q] = [Math.sin((1 - k) * w) / Math.sin(w), Math.sin(k * w) / Math.sin(w)];
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}

/** Planeta de puntos que gira siguiendo al avión. */
function Vuelo({ onEscala, onLlegar }: { onEscala: (parado: boolean) => void; onLlegar: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const quieto = useReducedMotion();

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth;
    const H = c.clientHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    g.scale(dpr, dpr);
    const R = Math.min(W, H) * 0.41;
    const [cx, cy] = [W / 2, H / 2];
    const tierra = puntosTierra();
    const r = rng(26);
    const estrellas = Array.from({ length: 70 }, () => [r() * W, r() * H, 0.4 + r() * 1.1, r() * 6]);
    let id = 0;
    let llego = false;
    let enEscala = false;
    const t0 = performance.now();

    const pintar = () => {
      const ms = performance.now() - t0;
      const t = quieto ? 1e9 : ms - SALE;
      const segundo = t - TRAMOS[0] - PARADA;
      const n = segundo > 0 ? 1 : 0;
      const k = suave(c01(n ? segundo / TRAMOS[1] : t / TRAMOS[0]));
      const parado = !quieto && t > TRAMOS[0] && segundo < 0;
      if (parado !== enEscala) {
        enEscala = parado;
        tic(parado ? 0 : 4);
        onEscala(parado);
      }
      const centro = ruta(n, k);
      // la vista sigue al avión, un poco retrasada para que se vea la estela
      const mira = ruta(n, Math.max(0, k - 0.05 * Math.sin(Math.PI * k)));
      const lon = Math.atan2(mira[0], mira[2]);
      const lat = Math.asin(mira[1]) * 0.8;
      const [sl, cl, sf, cf] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)];
      const ver = (x: number, y: number, z: number, h = 1): [number, number, number] => {
        const x1 = x * cl - z * sl;
        const z1 = x * sl + z * cl;
        return [cx + x1 * R * h, cy - (y * cf - z1 * sf) * R * h, y * sf + z1 * cf];
      };

      g.clearRect(0, 0, W, H);
      for (const [x, y, s, f] of estrellas) {
        g.globalAlpha = 0.35 + 0.35 * Math.sin(ms / 600 + f);
        g.fillStyle = '#fff';
        g.fillRect(x, y, s, s);
      }
      g.globalAlpha = 1;
      // atmósfera y océano
      let d = g.createRadialGradient(cx, cy, R * 0.94, cx, cy, R * 1.22);
      d.addColorStop(0, 'rgba(120, 170, 255, 0.42)');
      d.addColorStop(1, 'rgba(120, 170, 255, 0)');
      g.fillStyle = d;
      g.fillRect(0, 0, W, H);
      d = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      d.addColorStop(0, '#2c4a96');
      d.addColorStop(0.7, '#1a2a63');
      d.addColorStop(1, '#0d1538');
      g.fillStyle = d;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.fill();

      for (let i = 0; i < tierra.length; i += 3) {
        const [x, y, z] = ver(tierra[i], tierra[i + 1], tierra[i + 2]);
        if (z < 0.04) continue;
        const luz = 0.3 + 0.7 * z;
        g.fillStyle = `rgba(${Math.round(150 + 90 * luz)}, ${Math.round(190 + 50 * luz)}, ${Math.round(150 + 40 * luz)}, ${luz})`;
        const s = R * 0.0185 * (0.45 + 0.55 * z);
        g.beginPath();
        g.arc(x, y, s, 0, Math.PI * 2);
        g.fill();
      }

      // estela
      const alto = (q: number) => 1 + 0.13 * Math.sin(Math.PI * q);
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      const N = 70;
      for (let m = 0; m <= n; m++) {
        const hasta = m < n ? 1 : k;
        for (let i = 0; i < N * hasta; i++) {
          if (i % 3 === 2) continue;
          const f = Math.min(hasta, (i + 1) / N);
          const a = ver(...ruta(m, i / N), alto(i / N));
          const b = ver(...ruta(m, f), alto(f));
          if (a[2] < -0.1) continue;
          g.strokeStyle = `rgba(231, 196, 119, ${Math.max(0, Math.min(1, 0.4 + a[2]))})`;
          g.beginPath();
          g.moveTo(a[0], a[1]);
          g.lineTo(b[0], b[1]);
          g.stroke();
        }
      }

      // chinchetas: casa, escala y destino
      for (const [i, { nombre }] of [origen, escala, destino].entries()) {
        const p = PUNTOS[i];
        const [x, y, z] = ver(p[0], p[1], p[2]);
        if (z < 0.1) continue;
        const onda = (ms / 1500) % 1;
        g.strokeStyle = `rgba(255, 140, 160, ${(1 - onda) * z})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 4 + onda * 20, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = '#ff7d93';
        g.beginPath();
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = Math.min(1, z * 1.6);
        g.font = '700 14px "DM Sans", sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(10, 16, 44, 0.85)';
        g.strokeText(nombre, x, y + 24);
        g.fillStyle = '#fffaf0';
        g.fillText(nombre, x, y + 24);
        g.globalAlpha = 1;
      }

      // avión: sombra en el suelo y rumbo según la ruta
      if (n === 0 || k < 0.999) {
        const rumboEn = (m: number, q: number) => {
          const [u, w] = [Math.max(0, q - 0.004), Math.min(1, q + 0.004)];
          const [a, b] = [ver(...ruta(m, u), alto(u)), ver(...ruta(m, w), alto(w))];
          return Math.atan2(b[1] - a[1], b[0] - a[0]);
        };
        const p = ver(...centro, alto(k));
        let rumbo = rumboEn(n, k);
        if (parado) {
          // en tierra gira hasta encarar el segundo tramo
          let d = rumboEn(1, 0) - rumbo;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          rumbo += d * suave(c01((t - TRAMOS[0] - 900) / 1300));
        }
        const suelo = ver(...centro);
        const e = (R / 150) * (0.75 + 0.45 * Math.sin(Math.PI * k));
        const avion = (x: number, y: number, color: string) => {
          g.save();
          g.translate(x, y);
          g.rotate(rumbo);
          g.scale(e, e);
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(17, 0);
          g.bezierCurveTo(15, -3.4, 8, -3, 4, -3);
          g.lineTo(-4, -16);
          g.lineTo(-8, -16);
          g.lineTo(-4, -2.8);
          g.lineTo(-11, -2.4);
          g.lineTo(-15, -7);
          g.lineTo(-17.5, -7);
          g.lineTo(-15.5, 0);
          g.lineTo(-17.5, 7);
          g.lineTo(-15, 7);
          g.lineTo(-11, 2.4);
          g.lineTo(-4, 2.8);
          g.lineTo(-8, 16);
          g.lineTo(-4, 16);
          g.lineTo(4, 3);
          g.bezierCurveTo(8, 3, 15, 3.4, 17, 0);
          g.fill();
          g.restore();
        };
        avion(suelo[0] + 3, suelo[1] + 5, 'rgba(4, 8, 28, 0.35)');
        avion(p[0], p[1], '#fffaf0');
      }
      if (n === 1 && k >= 1 && !llego) {
        llego = true;
        tic(7);
        onLlegar();
      }
      id = requestAnimationFrame(pintar);
    };
    pintar();
    return () => cancelAnimationFrame(id);
  }, [onEscala, onLlegar, quieto]);

  return <canvas ref={ref} className="embarque-mundo" role="img" aria-label={`Un avión vuela de ${origen.nombre} a ${destino.nombre} con escala en ${escala.nombre}`} />;
}

/** Día 26: tarjeta de embarque. Se corta el resguardo y despega el avión. */
export default function Embarque() {
  const [cortada, setCortada] = useStored('embarque-cortada', false);
  const [vuelo, setVuelo] = useState(cortada ? 1 : 0);
  const [llego, setLlego] = useState(false);
  const [parado, setParado] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const giro = useTransform(x, [-140, 0, 140], [-13, 0, 13]);
  const rota = useRef(false);

  const cortar = useCallback(() => {
    if (rota.current) return;
    rota.current = true;
    rasgar();
    setCortada(true);
    window.setTimeout(() => setVuelo(1), 650);
  }, [setCortada]);
  const llegar = useCallback(() => setLlego(true), []);

  return (
    <div className="embarque">
      <div className="embarque-billete" data-cortada={cortada || undefined}>
        <div className="embarque-cuerpo">
          <p className="embarque-marca">
            <span>Tarjeta de embarque</span>
            <span>26 DIC</span>
          </p>
          <div className="embarque-ruta">
            <div>
              <strong>{origen.codigo}</strong>
              <small>{origen.nombre}</small>
            </div>
            <div className="embarque-tramo">
            <svg viewBox="0 0 90 30" aria-hidden>
              <path d="M4 25Q24 2 45 20Q66 2 86 25" />
              <circle cx="45" cy="20" r="4.5" />
              <path className="embarque-avioncito" transform="translate(-22 0)" d="M53 8l-9-6h-3l3 6-8-.5L33 4h-2l1.500 5.500L31 15h2l3-3.500 8-.500-3 6h3l9-6c4 0 6-.700 6-1.500S57 8 53 8z" />
            </svg>
              <small>escala en {escala.nombre}</small>
            </div>
            <div>
              <strong>{destino.codigo}</strong>
              <small>{destino.nombre}</small>
            </div>
          </div>
          <dl>
            {embarque.filas.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <AnimatePresence>
          {!cortada && (
            <motion.button
              type="button"
              className="embarque-resguardo"
              style={{ x, y, rotate: giro }}
              drag
              dragElastic={0.7}
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              onDrag={(_, i) => Math.hypot(i.offset.x, i.offset.y) > 115 && cortar()}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && cortar()}
              exit={{ y: 320, x: 70, rotate: 26, opacity: 0, transition: { duration: 0.75, ease: [0.4, 0, 0.9, 0.6] } }}
              aria-label="Cortar el resguardo"
            >
              <span className="embarque-codigo" aria-hidden />
              <span className="embarque-pasajera">{embarque.pasajera}</span>
              <motion.span className="embarque-pista" animate={{ y: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                {embarque.pista} ↓
              </motion.span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {vuelo > 0 && (
          <motion.div className="embarque-vuelo" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ duration: 0.6 }} onAnimationComplete={() => vuelo === 1 && !llego && document.querySelector('.embarque-vuelo')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
            <Vuelo key={vuelo} onEscala={setParado} onLlegar={llegar} />
            <div className="embarque-escala" aria-live="polite">
              <AnimatePresence>
                {parado && (
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                    <h3>{embarque.escala.titulo}</h3>
                    <p>{embarque.escala.texto}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <motion.div className="embarque-final" animate={{ opacity: llego ? 1 : 0, y: llego ? 0 : 12 }} initial={false} transition={{ duration: 0.6 }}>
              <h3>{embarque.final.titulo}</h3>
              <p>{embarque.final.texto}</p>
              {llego && <Polaroid {...embarque.foto} espera={0.5} />}
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!llego}
                onClick={() => {
                  setLlego(false);
                  setVuelo((v) => v + 1);
                }}
              >
                Volver a despegar
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
