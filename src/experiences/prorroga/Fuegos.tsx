import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { matriz } from '../../components/prorroga/led';
import { cohete } from '../../lib/sonido';

export type MandoFuegos = { lanzar: (x: number, y: number, figura?: string) => void };

type Chispa = { x: number; y: number; vx: number; vy: number; vida: number; dura: number; tono: number; luz: number; g: number; roce: number; brilla: boolean; gordo?: number };
type Cohete = { x: number; y: number; y0: number; x0: number; t: number; dura: number; ty: number; tx: number; figura?: string; tono: number };

const TONOS = [42, 345, 205, 155, 275, 18];

/** Cielo de fuegos artificiales. `figura` hace que las chispas formen ese texto antes de caer. */
export const Fuegos = forwardRef<MandoFuegos, { className?: string; solo?: boolean }>(function Fuegos({ className, solo }, mando) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cola = useRef<Cohete[]>([]);
  const solos = useRef(solo);
  solos.current = solo;

  useImperativeHandle(mando, () => ({
    lanzar(x, y, figura) {
      const c = ref.current!;
      const H = c.clientHeight;
      const x0 = x + (Math.random() - 0.5) * 70;
      cola.current.push({ x: x0, y: H, x0, y0: H, tx: x, ty: y, t: 0, dura: 0.75, figura, tono: TONOS[Math.floor(Math.random() * TONOS.length)] });
    },
  }));

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let [W, H] = [0, 0];
    const medir = () => {
      if (W === c.clientWidth && H === c.clientHeight) return;
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = W * dpr;
      c.height = H * dpr;
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    let ch: Chispa[] = [];
    let destello = 0;

    const estallar = (k: Cohete) => {
      destello = 0.24;
      cohete();
      const nueva = (vx: number, vy: number, x: Partial<Chispa> = {}) =>
        ch.push({ x: k.x, y: k.y, vx, vy, vida: 0, dura: 1.3 + Math.random() * 0.9, tono: k.tono, luz: 66, g: 62, roce: 1.7, brilla: Math.random() < 0.3, ...x });
      if (k.figura) {
        // la palabra anterior se apaga enseguida para que no se pisen
        ch.forEach((q) => q.gordo && (q.dura = Math.min(q.dura, q.vida + 0.15)));
        const [co, fi] = [44, 20];
        const m = matriz(k.figura, co, fi, 1);
        const u = Math.min((W * 0.86) / co, (H * 0.44) / fi);
        // llegan a su sitio en ~0,6 s gracias al roce, y ahí se quedan un momento
        const roce = 5.2;
        m.forEach((v, i) => {
          if (!v) return;
          const dx = W / 2 + ((i % co) - co / 2 + 0.5) * u - k.x;
          const dy = ((Math.floor(i / co) - fi / 2 + 0.5) * u);
          nueva(dx * roce, dy * roce, { roce, g: 5, dura: 2.7 + Math.random() * 0.7, luz: 58, gordo: Math.max(2.2, u * 0.62), brilla: false });
        });
        for (let i = 0; i < 40; i++) nueva(Math.cos(i) * 190 * Math.random(), Math.sin(i) * 190 * Math.random(), { luz: 85, dura: 0.8 });
        return;
      }
      const tipo = Math.floor(Math.random() * 3);
      const n = tipo === 1 ? 90 : 150;
      const V = Math.min(W, H) * (0.62 + Math.random() * 0.25);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const z = Math.random() * 2 - 1;
        const q = Math.sqrt(1 - z * z);
        if (tipo === 1) nueva(Math.cos((i / n) * 6.283) * V * 0.8, Math.sin((i / n) * 6.283) * V * 0.8 * 0.55, { luz: 72 });
        else nueva(Math.cos(a) * q * V, Math.sin(a) * q * V, tipo === 2 ? { dura: 2.4, g: 95, roce: 2.3, tono: 42, brilla: true } : i % 4 === 0 ? { tono: (k.tono + 45) % 360 } : {});
      }
    };

    let id = 0;
    let antes = performance.now();
    let espera = 0.8;
    const paso = (t: number) => {
      const dt = Math.min(0.04, (t - antes) / 1000);
      antes = t;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // se borra hacia transparente para que se vea el cielo de detrás
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = `rgba(0, 0, 0, ${1 - Math.exp(-dt * 6)})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      if (destello > 0) {
        g.fillStyle = `rgba(255, 226, 190, ${destello * 0.12})`;
        g.fillRect(0, 0, W, H);
        destello -= dt;
      }
      if (solos.current && (espera -= dt) < 0) {
        espera = 0.7 + Math.random() * 1.1;
        const x = W * (0.15 + Math.random() * 0.7);
        cola.current.push({ x, y: H, x0: x, y0: H, tx: x + (Math.random() - 0.5) * 60, ty: H * (0.16 + Math.random() * 0.34), t: 0, dura: 0.8, tono: TONOS[Math.floor(Math.random() * TONOS.length)] });
      }
      cola.current = cola.current.filter((k) => {
        k.t += dt / k.dura;
        const p = 1 - (1 - Math.min(1, k.t)) ** 2;
        const [ax, ay] = [k.x, k.y];
        k.x = k.x0 + (k.tx - k.x0) * p + Math.sin(k.t * 16) * 1.5;
        k.y = k.y0 + (k.ty - k.y0) * p;
        g.strokeStyle = 'rgba(255, 224, 170, 0.95)';
        g.lineWidth = 2.4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(k.x, k.y);
        g.stroke();
        if (k.t < 1) return true;
        estallar(k);
        return false;
      });
      ch = ch.filter((q) => {
        q.vida += dt;
        if (q.vida > q.dura) return false;
        const f = Math.exp(-q.roce * dt);
        q.vx *= f;
        q.vy = q.vy * f + q.g * dt;
        const [ax, ay] = [q.x, q.y];
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        const v = 1 - q.vida / q.dura;
        const a = Math.min(1, v * 1.8) * (q.brilla && v < 0.55 ? (Math.random() < 0.5 ? 0.2 : 1) : 1);
        g.strokeStyle = `hsla(${q.tono}, 100%, ${q.luz + (q.vida < 0.12 ? 20 : 0)}%, ${a})`;
        g.lineWidth = q.gordo ?? 1.2 + v * 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(q.x + 0.1, q.y);
        g.stroke();
        return true;
      });
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
});
