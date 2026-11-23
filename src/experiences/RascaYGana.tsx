import { useEffect, useRef } from 'react';
import { VoucherBlock } from '../components/blocks/VoucherBlock';
import { rascaYGana } from '../content/experiencias';
import { hearts, originOf } from '../lib/celebrate';
import { useStored } from '../lib/storage';

const BRUSH = 22; // radio del "dedo" en px
const REVEAL_AT = 0.5; // con la mitad rascada se descubre entero

/** Día 12: tarjeta dorada que se rasca con el dedo. Debajo, el premio y su vale. */
export default function RascaYGana() {
  const [revealed, setRevealed] = useStored<boolean>('rasca-revelado', false);
  const card = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;

    let W = 0;
    let H = 0;
    let drawing = false;
    let lastX = 0;
    let lastY = 0;
    let moves = 0;
    let done = false;

    // Capa dorada con brillo, puntitos y el texto "Rasca aquí"
    const paint = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';

      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#b98f3e');
      g.addColorStop(0.35, '#f3d48a');
      g.addColorStop(0.55, '#e7c477');
      g.addColorStop(0.8, '#fff1bf');
      g.addColorStop(1, '#b98f3e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(120, 85, 20, 0.18)';
      for (let i = 0; i < 260; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#5a3d10';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.round(Math.min(W, H) * 0.16)}px Fraunces, Georgia, serif`;
      ctx.fillText(rascaYGana.rasca, W / 2, H / 2 - 6);
      ctx.font = `500 ${Math.round(Math.min(W, H) * 0.075)}px "DM Sans", system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(90, 61, 16, 0.7)';
      ctx.fillText('con el dedo', W / 2, H / 2 + Math.min(W, H) * 0.14);
    };

    const scratch = (x: number, y: number) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineWidth = BRUSH * 2;
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, BRUSH, 0, Math.PI * 2);
      ctx.fill();
      lastX = x;
      lastY = y;
      if (++moves % 6 === 0) check();
    };

    // Proporción rascada, muestreando la transparencia
    const check = () => {
      if (done) return;
      const { width, height } = canvas;
      const data = ctx.getImageData(0, 0, width, height).data;
      let clear = 0;
      let total = 0;
      for (let i = 3; i < data.length; i += 4 * 24) {
        total++;
        if (data[i] < 40) clear++;
      }
      if (clear / total >= REVEAL_AT) {
        done = true;
        canvas.classList.add('is-gone');
        hearts(originOf(card.current));
        window.setTimeout(() => setRevealed(true), 600);
      }
    };

    const pos = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const down = (e: PointerEvent) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      [lastX, lastY] = pos(e);
      scratch(lastX, lastY);
    };
    const move = (e: PointerEvent) => {
      if (!drawing) return;
      const [x, y] = pos(e);
      scratch(x, y);
    };
    const up = () => {
      drawing = false;
      check();
    };

    paint();
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [revealed, setRevealed]);

  return (
    <div className="rasca">
      <div className="rasca-tarjeta" ref={card}>
        <div className="rasca-premio">
          <span className="rasca-titulo">{rascaYGana.titulo}</span>
          <span className="rasca-icono" aria-hidden>
            🍫
          </span>
          <strong>{rascaYGana.premio}</strong>
        </div>
        {!revealed && <canvas ref={canvasRef} className="rasca-capa" aria-label={`${rascaYGana.rasca}: tarjeta para rascar`} />}
      </div>

      {revealed && (
        <div className="rasca-canje">
          <VoucherBlock id={rascaYGana.vale.id} label={rascaYGana.vale.label} whatsappText={rascaYGana.vale.whatsappText} />
          <p className="rasca-nota">{rascaYGana.nota}</p>
        </div>
      )}
    </div>
  );
}
