import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { matriz } from '../../components/prorroga/led';
import { mantenElDedo } from '../../content/prorroga';
import { latido, tic } from '../../lib/sonido';
import { rng } from '../../lib/seed';
import { Polaroid } from './Polaroid';

const N = 620;
/** Segundos que hay que aguantar. */
const AGUANTA = 2.7;
const LATE = 0.92;

type Estrella = { x: number; y: number; vx: number; vy: number; r: number; f: number; k: number; hx: number; hy: number };

/** Día 30: las estrellas acuden al dedo, laten con él y forman una palabra. */
export default function MantenElDedo() {
  const ref = useRef<HTMLCanvasElement>(null);
  const dedo = useRef<{ x: number; y: number } | null>(null);
  const [frase, setFrase] = useState(-1);
  const [tocando, setTocando] = useState(false);
  const [vistas, setVistas] = useState(0);
  const quieto = useReducedMotion();
  const cual = useRef(0);
  const formar = useRef<(palabra: string) => void>(() => undefined);
  const estado = useRef<'libre' | 'dedo' | 'palabra'>('libre');

  const completar = useCallback(() => {
    const i = cual.current % mantenElDedo.frases.length;
    cual.current++;
    estado.current = 'palabra';
    formar.current(mantenElDedo.frases[i].letras);
    setFrase(i);
    setVistas((v) => Math.min(mantenElDedo.frases.length, v + 1));
    tic(12);
    window.setTimeout(() => tic(16), 110);
  }, []);

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    const r = rng(30);
    let e: Estrella[] = [];
    const medir = () => {
      const [w, h] = [c.clientWidth, c.clientHeight];
      if (!w || (w === W && h === H)) return;
      [W, H] = [w, h];
      c.width = W * dpr;
      c.height = H * dpr;
      e = Array.from({ length: N }, () => {
        const [x, y] = [r() * W, r() * H];
        return { x, y, vx: 0, vy: 0, r: 0.5 + r() ** 3 * 1.6, f: r() * 6.28, k: 0.6 + r() * 0.8, hx: x, hy: y };
      });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);

    formar.current = (s) => {
      const [co, fi] = [46, 20];
      const m = matriz(s, co, fi, 1.05);
      const p: [number, number][] = [];
      m.forEach((v, i) => v && p.push([i % co, Math.floor(i / co)]));
      const u = Math.min((W * 0.9) / co, (H * 0.6) / fi);
      const orden = e.map((_, i) => i).sort((a, b) => e[a].f - e[b].f);
      orden.forEach((q, i) => {
        if (i < p.length) {
          e[q].hx = W / 2 + (p[i][0] - co / 2 + 0.5) * u;
          e[q].hy = H * 0.46 + (p[i][1] - fi / 2 + 0.5) * u;
          e[q].k = 1.4;
        } else {
          e[q].hx = r() * W;
          e[q].hy = r() * H;
          e[q].k = 0.5;
        }
      });
    };

    let id = 0;
    let antes = performance.now();
    let carga = 0;
    let golpeAnt = 0;
    const paso = (t: number) => {
      const dt = Math.min(0.04, (t - antes) / 1000);
      antes = t;
      const d = dedo.current;
      const s = estado.current;
      if (s === 'dedo' && d) {
        const previo = Math.floor(carga / LATE);
        carga += dt;
        if (Math.floor(carga / LATE) !== previo || golpeAnt === 0) {
          latido();
          golpeAnt = t;
        }
        if (carga >= AGUANTA) {
          carga = 0;
          golpeAnt = 0;
          completar();
        }
      } else if (carga > 0 && s !== 'palabra') {
        carga = Math.max(0, carga - dt * 2);
        golpeAnt = 0;
      }
      const l = (carga % LATE) / LATE;
      const pulso = Math.exp(-l * 9) + 0.6 * Math.exp(-Math.abs(l - 0.22) * 16);

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(12, 14, 40, ${s === 'palabra' ? 0.62 : 0.34})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';

      if (s === 'dedo' && d) {
        const R = 46 + pulso * 16 + carga * 12;
        const h = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, R * 2.1);
        h.addColorStop(0, `rgba(255, 150, 160, ${0.18 + pulso * 0.16})`);
        h.addColorStop(1, 'rgba(255, 120, 150, 0)');
        g.fillStyle = h;
        g.fillRect(0, 0, W, H);
        g.lineCap = 'round';
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(255, 220, 170, 0.35)';
        g.beginPath();
        g.arc(d.x, d.y, 60, -Math.PI / 2, -Math.PI / 2 + (carga / AGUANTA) * Math.PI * 2);
        g.stroke();
      }

      for (let i = 0; i < e.length; i++) {
        const q = e[i];
        if (s === 'dedo' && d) {
          // órbita alrededor del dedo: cada una con su radio y su prisa
          const R = (34 + (q.f / 6.28) * 74) * (1 + pulso * 0.16) - carga * 7;
          const a = q.f * 7 + (t / 1000) * (1.1 + q.k) * (i % 2 ? 1 : -1);
          q.vx += (d.x + Math.cos(a) * R - q.x) * dt * 26;
          q.vy += (d.y + Math.sin(a) * R - q.y) * dt * 26;
          q.vx *= 0.86;
          q.vy *= 0.86;
        } else {
          const tira = s === 'palabra' ? 34 * q.k : 2.4;
          const [ax, ay] = s === 'palabra' ? [0, 0] : [Math.sin(t / 2600 + q.f) * 9, Math.cos(t / 3100 + q.f * 2) * 9];
          q.vx += (q.hx + ax - q.x) * dt * tira;
          q.vy += (q.hy + ay - q.y) * dt * tira;
          q.vx *= 0.87;
          q.vy *= 0.87;
        }
        if (quieto && s === 'palabra') [q.x, q.y] = [q.hx, q.hy];
        else {
          q.x += q.vx * dt * 14;
          q.y += q.vy * dt * 14;
        }
        const letra = s === 'palabra' && q.k === 1.4;
        const brilla = letra ? 0.85 + 0.15 * Math.sin(t / 300 + q.f * 3) : 0.42 + 0.35 * Math.sin(t / 700 + q.f * 4);
        const rad = letra ? 2.5 : q.r * (s === 'dedo' ? 1.15 + pulso * 0.5 : 1);
        g.fillStyle = letra || s === 'dedo' ? `rgba(255, ${letra ? 176 + ((i * 7) % 44) : 190 + ((i * 7) % 50)}, ${letra ? 96 : 175}, ${letra ? brilla * 0.62 : brilla})` : `rgba(214, 222, 255, ${brilla})`;
        g.beginPath();
        g.arc(q.x, q.y, rad, 0, Math.PI * 2);
        g.fill();
      }
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [completar, quieto]);

  const sitio = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  };
  const empezar = (p: { x: number; y: number }) => {
    dedo.current = p;
    estado.current = 'dedo';
    setFrase(-1);
    setTocando(true);
  };
  const soltar = () => {
    dedo.current = null;
    if (estado.current === 'dedo') estado.current = 'libre';
    setTocando(false);
  };

  const todas = vistas >= mantenElDedo.frases.length;
  return (
    <div className="dedo">
      <canvas
        ref={ref}
        role="button"
        tabIndex={0}
        aria-label={mantenElDedo.pista}
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          empezar(sitio(ev));
        }}
        onPointerMove={(ev) => dedo.current && (dedo.current = sitio(ev))}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onContextMenu={(ev) => ev.preventDefault()}
        onKeyDown={(ev) => {
          if (ev.repeat || (ev.key !== ' ' && ev.key !== 'Enter')) return;
          ev.preventDefault();
          empezar({ x: ev.currentTarget.clientWidth / 2, y: ev.currentTarget.clientHeight / 2 });
        }}
        onKeyUp={soltar}
      />
      <AnimatePresence>
        {!tocando && frase < 0 && (
          <motion.div className="dedo-pista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span aria-hidden />
            <p>{mantenElDedo.pista}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="dedo-texto" aria-live="polite">
        <AnimatePresence mode="wait">
          {frase >= 0 && (
            <motion.p key={frase + vistas * 10} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.55 }}>
              {mantenElDedo.frases[frase].texto}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {frase >= 0 && mantenElDedo.frases[frase].foto && <Polaroid src={mantenElDedo.frases[frase].foto!} giro={3} espera={0.9} />}
      <p className="dedo-pie">{todas ? mantenElDedo.fin : vistas ? `${vistas} de ${mantenElDedo.frases.length} mensajes. Pon el dedo otra vez para el siguiente.` : 'Hay cinco mensajes escondidos.'}</p>
    </div>
  );
}
