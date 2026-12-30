import { useEffect, useRef } from 'react';

const N = 32;
export type ModoLuces = 'nada' | 'suben' | 'lejos' | 'infinito';

const azar = (i: number) => {
  const s = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Una luz por puerta del calendario. Suben del mar, se quedan arriba y al final dibujan el infinito. */
export function Luces({ modo, quieto }: { modo: ModoLuces; quieto: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const m = useRef(modo);
  const desde = useRef(0);
  if (m.current !== modo) {
    m.current = modo;
    desde.current = performance.now();
  }

  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let [W, H] = [0, 0];
    const medir = () => {
      W = c.clientWidth;
      H = c.clientHeight;
      c.width = W * dpr;
      c.height = H * dpr;
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    // el resplandor se pinta una vez y se estampa
    const sello = document.createElement('canvas');
    sello.width = sello.height = 96;
    const s = sello.getContext('2d')!;
    const r = s.createRadialGradient(48, 48, 0, 48, 48, 48);
    r.addColorStop(0, 'rgba(255,250,226,1)');
    r.addColorStop(0.13, 'rgba(255,226,150,0.95)');
    r.addColorStop(0.3, 'rgba(255,170,80,0.32)');
    r.addColorStop(1, 'rgba(255,140,60,0)');
    s.fillStyle = r;
    s.fillRect(0, 0, 96, 96);

    const luz = Array.from({ length: N }, (_, i) => ({ x: W * (0.06 + 0.88 * azar(i)), y: H * 1.05, a: 0, k: 0.7 + azar(i + 50) * 0.6 }));
    let id = 0;
    let antes = performance.now();
    const paso = (t: number) => {
      const dt = Math.min(0.05, (t - antes) / 1000);
      antes = t;
      const ya = (t - desde.current) / 1000;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      luz.forEach((l, i) => {
        const modo = m.current;
        let [x, y, a, tam, v] = [l.x, l.y, 0, 30, 0.5];
        const vaiven = quieto ? 0 : Math.sin(t / 1900 + i * 2.1);
        if (modo === 'suben' || modo === 'lejos') {
          const lejos = modo === 'lejos';
          x = W * (0.04 + 0.92 * azar(i)) + vaiven * 9;
          y = H * (lejos ? 0.03 + 0.2 * azar(i + 20) : 0.08 + 0.6 * azar(i + 20)) + Math.cos(t / 2300 + i) * 6;
          a = ya < i * 0.09 && !lejos ? 0 : lejos ? 0.42 : 0.8;
          tam = (lejos ? 20 : 34) * l.k;
          v = lejos ? 0.6 : 0.75;
        } else if (modo === 'infinito') {
          // lemniscata: cada luz persigue su sitio en la curva, y la curva no para
          const u = (i / N) * Math.PI * 2 + (quieto ? 0 : t / 5200);
          const A = Math.min(W * 0.4, 230);
          const q = 1 + Math.sin(u) ** 2;
          x = W / 2 + (A * Math.cos(u)) / q;
          // en pantallas bajas baja un poco, para no pisar el texto
          y = Math.max(H * 0.36, Math.min(290, H * 0.47)) + (A * 1.15 * Math.sin(u) * Math.cos(u)) / q;
          a = 1;
          tam = 46;
          v = 1.9;
        }
        const f = quieto ? 1 : 1 - Math.exp(-dt * v * (modo === 'infinito' ? Math.min(1, 0.2 + ya) : 1));
        if (a > 0 || l.a > 0.01) {
          l.x += (x - l.x) * f;
          l.y += (y - l.y) * f;
        }
        l.a += (a - l.a) * (1 - Math.exp(-dt * 2));
        if (l.a < 0.01) return;
        g.globalAlpha = Math.min(1, l.a * (quieto ? 1 : 0.86 + 0.14 * Math.sin(t / 260 + i * 5)));
        g.drawImage(sello, l.x - tam / 2, l.y - tam / 2, tam, tam);
        if (modo === 'infinito') g.drawImage(sello, l.x - tam / 4, l.y - tam / 4, tam / 2, tam / 2);
      });
      g.globalAlpha = 1;
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [quieto]);

  return <canvas ref={ref} className="amanecer-luces" aria-hidden />;
}
