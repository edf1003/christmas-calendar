import * as THREE from 'three';
import { numeroDia } from '../../lib/clock';

/** Texturas pintadas en canvas: papel de regalo, grano de papel y la carta escrita. */

const HEART = new Path2D(
  'M12 21s-7.5-4.6-9.6-9.2C.8 8.3 2.9 4.5 6.6 4.5c2.2 0 3.6 1.2 4.4 2.5.8-1.3 2.2-2.5 4.4-2.5 3.7 0 5.8 3.8 4.2 7.3C19.5 16.4 12 21 12 21z',
);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

/** Papel de regalo granate con corazoncitos dorados al tresbolillo. Un azulejo ≈ 25 cm. */
export function makeWrappingPaper(): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S, S);
  const grad = g.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, '#8e1f31');
  grad.addColorStop(0.5, '#9a2437');
  grad.addColorStop(1, '#871b2d');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  const r = rng(7);
  // fibras del papel
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,220,220' : '40,0,10'},${0.025 + r() * 0.03})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1);
  }

  const cell = S / 4;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0) + cell / 4;
      const y = row * cell + cell / 2;
      g.save();
      g.translate(x, y);
      g.rotate(((row * 4 + col) % 3 - 1) * 0.22);
      g.scale(1.25, 1.25);
      g.translate(-12, -12);
      g.fillStyle = '#e7c477';
      g.shadowColor = 'rgba(0,0,0,0.25)';
      g.shadowBlur = 2;
      g.fill(HEART);
      g.restore();

      // puntitos entre corazones
      g.fillStyle = 'rgba(247, 222, 160, 0.75)';
      g.beginPath();
      g.arc(x + cell / 2, y, 3, 0, Math.PI * 2);
      g.fill();
      // y para que el patrón case en el borde
      if (col === 3 && row % 2) {
        g.save();
        g.translate(x - S, y);
        g.rotate(((row * 4 + col) % 3 - 1) * 0.22);
        g.scale(1.25, 1.25);
        g.translate(-12, -12);
        g.fillStyle = '#e7c477';
        g.fill(HEART);
        g.restore();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 8;
  return tex;
}

/** Grano de papel en escala de grises para bumpMap / roughnessMap. */
export function makePaperGrain(seed = 3): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  const img = g.createImageData(S, S);
  const r = rng(seed);
  for (let i = 0; i < S * S; i++) {
    const v = 150 + (r() - 0.5) * 70;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalAlpha = 0.12;
  for (let i = 0; i < 380; i++) {
    g.strokeStyle = r() > 0.5 ? '#fff' : '#000';
    g.beginPath();
    const x = r() * S;
    const y = r() * S;
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 6);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

/** Forro del sobre: rosa empolvado con un estampado fino de ramitas. */
export function makeEnvelopeLiner(): THREE.CanvasTexture {
  const S = 256;
  const [c, g] = canvas(S, S);
  g.fillStyle = '#e9b8c2';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(160, 60, 85, 0.35)';
  g.lineWidth = 1.4;
  for (let y = 16; y < S; y += 32) {
    for (let x = (y / 32) % 2 ? 0 : 16; x < S + 16; x += 32) {
      g.beginPath();
      g.moveTo(x - 6, y + 6);
      g.quadraticCurveTo(x, y - 2, x + 6, y - 6);
      g.stroke();
      g.fillStyle = 'rgba(231, 196, 119, 0.7)';
      g.beginPath();
      g.arc(x + 6, y - 6, 1.8, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

type LetterText = {
  recipient: string;
  sender: string;
  year: number;
  paragraphs: readonly string[];
  closing: string;
};

/** Parte un texto en líneas que caben en `maxWidth` con la fuente actual del contexto. */
function wrap(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * La carta que se lee, en vertical (proporción 3:4, igual que la carta 3D desplegada).
 * Se dobla por la mitad: la mitad inferior usa v∈[0, .5] y la superior v∈[.5, 1].
 * Se vuelve a pintar cuando las fuentes terminan de cargar.
 */
export function makeLetter(text: LetterText): THREE.CanvasTexture {
  const W = 1200;
  const H = 1600;
  const M = 118; // margen interior
  const [c, g] = canvas(W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;

  const draw = () => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(1, '#f9f0e0');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const r = rng(11);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(120, 90, 50, ${0.012 + r() * 0.022})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 3, 1.5);
    }
    // marco dorado fino
    g.strokeStyle = 'rgba(185, 143, 62, 0.6)';
    g.lineWidth = 3;
    g.strokeRect(50, 50, W - 100, H - 100);
    g.strokeStyle = 'rgba(185, 143, 62, 0.28)';
    g.lineWidth = 2;
    g.strokeRect(66, 66, W - 132, H - 132);

    // florecita
    g.save();
    g.translate(M + 44, 214);
    for (let k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3);
      g.fillStyle = k % 2 ? '#f2c4ce' : '#f7a8b8';
      g.beginPath();
      g.ellipse(0, -26, 14, 26, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#e7c477';
    g.beginPath();
    g.arc(0, 0, 12, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const headX = M + 112;
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#b98f3e';
    g.font = '700 32px "DM Sans", system-ui, sans-serif';
    if ('letterSpacing' in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '4px';
    g.fillText(`DICIEMBRE ${text.year}`, headX, 192);
    if ('letterSpacing' in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
    g.fillStyle = '#2d1a2b';
    g.font = '400 92px Fraunces, Georgia, serif';
    g.fillText(`Para ${text.recipient}`, headX, 278);

    // cuerpo: el tamaño se ajusta para que todo quepa antes de la firma
    const bodyTop = 400;
    const bodyBottom = H - 330;
    let size = 58;
    let laid: string[][] = [];
    let lineH = 0;
    const gap = () => size * 0.75;
    for (; size > 34; size -= 2) {
      g.font = `400 ${size}px "DM Sans", system-ui, sans-serif`;
      lineH = size * 1.5;
      laid = text.paragraphs.map((p) => wrap(g, p, W - M * 2));
      const total = laid.reduce((acc, l) => acc + l.length * lineH, 0) + gap() * (laid.length - 1);
      if (total <= bodyBottom - bodyTop) break;
    }
    g.fillStyle = '#3a1f33';
    let y = bodyTop + size;
    for (const lines of laid) {
      for (const line of lines) {
        g.fillText(line, M, y);
        y += lineH;
      }
      y += gap();
    }

    g.fillStyle = '#9c7a35';
    g.font = 'italic 400 56px Fraunces, Georgia, serif';
    g.fillText(text.closing, M, H - 236);
    g.font = 'italic 400 72px Fraunces, Georgia, serif';
    g.fillText(text.sender, M, H - 150);
    g.save();
    g.translate(W - M - 92, H - 260);
    g.scale(3.6, 3.6);
    g.fillStyle = '#c23a52';
    g.fill(HEART);
    g.restore();

    // pliegue central, muy suave para no estorbar la lectura
    const fold = g.createLinearGradient(0, H / 2 - 18, 0, H / 2 + 18);
    fold.addColorStop(0, 'rgba(0,0,0,0)');
    fold.addColorStop(0.5, 'rgba(110, 80, 40, 0.09)');
    fold.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fold;
    g.fillRect(0, H / 2 - 18, W, 36);
    tex.needsUpdate = true;
  };

  draw();
  if (typeof document !== 'undefined' && document.fonts) {
    Promise.all([
      document.fonts.load('400 92px Fraunces'),
      document.fonts.load('italic 400 72px Fraunces'),
      document.fonts.load('700 32px "DM Sans"'),
      document.fonts.load('400 56px "DM Sans"'),
    ])
      .then(draw)
      .catch(() => undefined);
  }
  return tex;
}

export type PaperPattern = 'hearts' | 'dots' | 'stripes' | 'stars' | 'snow';

function star5(g: CanvasRenderingContext2D, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function snowflake(g: CanvasRenderingContext2D, r: number) {
  g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    g.save();
    g.rotate((k * Math.PI) / 3);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -r);
    g.moveTo(0, -r * 0.55);
    g.lineTo(-r * 0.22, -r * 0.75);
    g.moveTo(0, -r * 0.55);
    g.lineTo(r * 0.22, -r * 0.75);
    g.stroke();
    g.restore();
  }
}

/**
 * Papel de regalo de un día: color base (el de la casilla) y estampado dorado.
 * Un azulejo ≈ 25 cm; los motivos se repiten por los bordes para que case.
 */
export function makePatternPaper(base: string, pattern: PaperPattern, seed = 1): THREE.CanvasTexture {
  const S = 512;
  const [c, g] = canvas(S, S);
  const col = new THREE.Color(base);
  const dark = col.clone().offsetHSL(0, 0, -0.05).getStyle();
  const light = col.clone().offsetHSL(0, 0, 0.04).getStyle();
  const grad = g.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, light);
  grad.addColorStop(0.5, col.getStyle());
  grad.addColorStop(1, dark);
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);

  const r = rng(seed * 97 + 5);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,235,225' : '20,0,10'},${0.02 + r() * 0.03})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1);
  }

  const gold = '#e7c477';
  const cream = 'rgba(250, 238, 214, 0.85)';
  // dibuja un motivo en (x, y) y en sus copias desplazadas para que el azulejo case
  const tiled = (x: number, y: number, fn: () => void) => {
    for (const dx of [-S, 0, S]) {
      for (const dy of [-S, 0, S]) {
        g.save();
        g.translate(x + dx, y + dy);
        fn();
        g.restore();
      }
    }
  };

  if (pattern === 'stripes') {
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate(-Math.PI / 4);
    for (let i = -8; i <= 8; i++) {
      g.fillStyle = gold;
      g.fillRect(i * 90.5 - 13, -S, 26, S * 2);
      g.fillStyle = cream;
      g.fillRect(i * 90.5 + 24, -S, 5, S * 2);
    }
    g.restore();
  } else {
    const cell = S / 4;
    for (let row = 0; row < 4; row++) {
      for (let colI = 0; colI < 4; colI++) {
        const x = colI * cell + (row % 2 ? cell / 2 : 0) + cell / 4;
        const y = row * cell + cell / 2;
        const rot = (((row * 4 + colI) % 3) - 1) * 0.3;
        tiled(x, y, () => {
          g.rotate(rot);
          g.fillStyle = gold;
          g.strokeStyle = gold;
          if (pattern === 'hearts') {
            g.scale(1.3, 1.3);
            g.translate(-12, -12);
            g.fill(HEART);
          } else if (pattern === 'dots') {
            g.beginPath();
            g.arc(0, 0, 13, 0, Math.PI * 2);
            g.fill();
          } else if (pattern === 'stars') {
            star5(g, 17);
          } else {
            g.lineWidth = 3.2;
            snowflake(g, 17);
          }
        });
        tiled(x + cell / 2, y, () => {
          g.fillStyle = cream;
          g.beginPath();
          g.arc(0, 0, pattern === 'dots' ? 5 : 3, 0, Math.PI * 2);
          g.fill();
        });
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = 8;
  return tex;
}

/** Etiqueta de cartulina con el número del día (fondo transparente fuera de la forma). */
export function makeGiftTag(day: number): THREE.CanvasTexture {
  const W = 320;
  const H = 200;
  const [c, g] = canvas(W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    g.clearRect(0, 0, W, H);
    // cartulina con la punta recortada hacia la izquierda (donde va el cordel)
    g.beginPath();
    g.moveTo(58, 8);
    g.lineTo(W - 20, 8);
    g.quadraticCurveTo(W - 8, 8, W - 8, 20);
    g.lineTo(W - 8, H - 20);
    g.quadraticCurveTo(W - 8, H - 8, W - 20, H - 8);
    g.lineTo(58, H - 8);
    g.lineTo(8, H / 2);
    g.closePath();
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(1, '#f3e6cc');
    g.fillStyle = bg;
    g.fill();
    g.strokeStyle = 'rgba(185, 143, 62, 0.8)';
    g.lineWidth = 4;
    g.stroke();
    // ojal
    g.fillStyle = '#b98f3e';
    g.beginPath();
    g.arc(44, H / 2, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0)';
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc(44, H / 2, 6, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = 'source-over';

    g.fillStyle = '#2d1a2b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 112px Fraunces, Georgia, serif';
    g.fillText(String(numeroDia(day)), 190, H / 2 - 2);
    g.fillStyle = '#b98f3e';
    g.font = '700 22px "DM Sans", system-ui, sans-serif';
    g.fillText(day > 31 ? 'ENE' : 'DIC', 190, H - 30);
    tex.needsUpdate = true;
  };
  draw();
  if (typeof document !== 'undefined' && document.fonts) {
    Promise.all([document.fonts.load('600 112px Fraunces'), document.fonts.load('700 22px "DM Sans"')])
      .then(draw)
      .catch(() => undefined);
  }
  return tex;
}
