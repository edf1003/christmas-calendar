import * as THREE from 'three';
import { azar } from '../cielo';

type Ctx = CanvasRenderingContext2D;

function lienzo(w: number, h: number, pintar: (c: Ctx) => void, repetir = false) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  pintar(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Color y luz propia de una pared: la luz solo está en las ventanas encendidas. */
export type Pared = { map: THREE.Texture; emissiveMap: THREE.Texture };

/** Fachada con ventanas de marco, repisa con nieve y, en las encendidas, un degradado cálido. */
export function fachada(cols: number, filas: number, muro: string, semilla: number, { encendidas = 0.6, casa = false } = {}): Pared {
  const u = 64;
  const caja = (i: number) => [(i % cols) * u + (casa ? 16 : 15), Math.floor(i / cols) * u + 11, casa ? 32 : 34, casa ? 40 : 42] as const;
  const lucen = (i: number) => azar(i * 3 + semilla) < encendidas;
  const map = lienzo(cols * u, filas * u, (c) => {
    c.fillStyle = muro;
    c.fillRect(0, 0, cols * u, filas * u);
    // la pared no es plana: manchas suaves y sombra bajo el alero
    for (let i = 0; i < cols * filas * 14; i++) {
      c.fillStyle = `rgba(${azar(i) > 0.5 ? '255,255,255' : '0,0,20'},0.035)`;
      c.fillRect(azar(i * 2 + 1) * cols * u, azar(i * 2 + 2) * filas * u, 12 + azar(i + 3) * 40, 5);
    }
    const g = c.createLinearGradient(0, 0, 0, filas * u);
    g.addColorStop(0, 'rgba(10,5,35,0.4)');
    g.addColorStop(0.25, 'rgba(10,5,35,0)');
    g.addColorStop(1, 'rgba(10,5,35,0.18)');
    c.fillStyle = g;
    c.fillRect(0, 0, cols * u, filas * u);
    for (let i = 0; i < cols * filas; i++) {
      const [x, y, w, h] = caja(i);
      if (casa) {
        c.fillStyle = '#f3e6d6';
        c.fillRect(x - 4, y - 4, w + 8, h + 8);
      }
      c.fillStyle = lucen(i) ? '#7a5030' : '#1c1a3a';
      c.fillRect(x, y, w, h);
      if (casa) {
        c.fillStyle = '#f3e6d6';
        c.fillRect(x + w / 2 - 1.5, y, 3, h);
        c.fillRect(x, y + h / 2 - 1.5, w, 3);
        c.fillStyle = '#ffffff';
        c.fillRect(x - 6, y + h + 1, w + 12, 5);
      }
    }
  });
  const emissiveMap = lienzo(cols * u, filas * u, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, cols * u, filas * u);
    for (let i = 0; i < cols * filas; i++) {
      if (!lucen(i)) continue;
      const [x, y, w, h] = caja(i);
      const g = c.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, i % 3 ? '#ffb95e' : '#ffe0a0');
      g.addColorStop(1, i % 3 ? '#e88538' : '#ffb95e');
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
      if (casa) {
        c.fillStyle = '#000';
        c.fillRect(x + w / 2 - 1.5, y, 3, h);
        c.fillRect(x, y + h / 2 - 1.5, w, 3);
      }
    }
  });
  return { map, emissiveMap };
}

/** Arco apuntado, el dibujo que se repite por toda la catedral. */
function ojiva(c: Ctx, x: number, y: number, w: number, h: number) {
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x, y + w * 0.8);
  c.quadraticCurveTo(x + w * 0.08, y + w * 0.2, x + w / 2, y);
  c.quadraticCurveTo(x + w * 0.92, y + w * 0.2, x + w, y + w * 0.8);
  c.lineTo(x + w, y + h);
  c.closePath();
}

function piedra(c: Ctx, w: number, h: number) {
  c.fillStyle = '#e9cfa6';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) {
    for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) {
      c.fillStyle = `rgba(110,70,50,${0.04 + azar(x * 3 + y) * 0.12})`;
      c.fillRect(x, y, 31, 15);
    }
  }
}

/** Torre de la catedral: tres cuerpos con ventanales góticos. */
export const torreGotica = () =>
  lienzo(256, 832, (c) => {
    piedra(c, 256, 832);
    for (const y of [40, 300, 560]) {
      for (const x of [44, 140]) {
        c.fillStyle = '#fbe9c6';
        ojiva(c, x - 9, y - 14, 90, 214);
        c.fill();
        c.fillStyle = '#5d3444';
        ojiva(c, x, y, 72, 200);
        c.fill();
        // parteluz y tracería
        c.strokeStyle = '#f0d9b0';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(x + 36, y + 60);
        c.lineTo(x + 36, y + 200);
        c.stroke();
        c.beginPath();
        c.arc(x + 36, y + 44, 15, 0, 7);
        c.stroke();
      }
      c.fillStyle = '#fbe9c6';
      c.fillRect(0, y + 218, 256, 12);
      c.fillStyle = 'rgba(80,45,50,0.45)';
      c.fillRect(0, y + 230, 256, 7);
    }
    c.fillStyle = '#f6dfb6';
    for (const x of [0, 118, 240]) c.fillRect(x, 0, x === 118 ? 20 : 16, 832);
  });

/** Aguja calada: rombos huecos entre nervios. */
export const agujaGotica = () =>
  lienzo(512, 512, (c) => {
    c.fillStyle = '#f2d9ad';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#6d3f4a';
    for (let i = 0; i < 8; i++) {
      for (let f = 0; f < 9; f++) {
        const x = i * 64 + 32;
        const y = 28 + f * 56;
        c.beginPath();
        c.moveTo(x, y - 21);
        c.lineTo(x + 17, y);
        c.lineTo(x, y + 21);
        c.lineTo(x - 17, y);
        c.fill();
      }
      c.fillStyle = '#fff0cf';
      c.fillRect(i * 64 - 4, 0, 8, 512);
      c.fillStyle = '#6d3f4a';
    }
  });

/** Portada: puerta con arquivoltas, rosetón y galería de arcos. */
export const portada = () => {
  const rosa = (c: Ctx, hueco: string, nervio: string) => {
    c.fillStyle = hueco;
    c.beginPath();
    c.arc(256, 300, 92, 0, 7);
    c.fill();
    c.strokeStyle = nervio;
    c.lineWidth = 6;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      c.beginPath();
      c.moveTo(256 + Math.cos(a) * 26, 300 + Math.sin(a) * 26);
      c.lineTo(256 + Math.cos(a) * 92, 300 + Math.sin(a) * 92);
      c.stroke();
      c.beginPath();
      c.arc(256 + Math.cos(a + 0.26) * 72, 300 + Math.sin(a + 0.26) * 72, 15, 0, 7);
      c.stroke();
    }
    c.beginPath();
    c.arc(256, 300, 26, 0, 7);
    c.stroke();
  };
  const map = lienzo(512, 768, (c) => {
    piedra(c, 512, 768);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#5d3444';
      ojiva(c, 34 + i * 65, 44, 46, 116);
      c.fill();
    }
    c.fillStyle = '#fbe9c6';
    c.fillRect(0, 174, 512, 14);
    c.fillRect(0, 418, 512, 14);
    c.beginPath();
    c.arc(256, 300, 108, 0, 7);
    c.fill();
    rosa(c, '#7a4a2c', '#f6dfb6');
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#c79f78' : '#fbe9c6';
      ojiva(c, 126 + i * 18, 460 + i * 20, 260 - i * 36, 320);
      c.fill();
    }
    c.fillStyle = '#7a4a2c';
    ojiva(c, 200, 546, 112, 230);
    c.fill();
  });
  const emissiveMap = lienzo(512, 768, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 512, 768);
    rosa(c, '#ffb14e', '#000');
    const g = c.createLinearGradient(0, 546, 0, 768);
    g.addColorStop(0, '#e88538');
    g.addColorStop(1, '#ffd891');
    c.fillStyle = g;
    ojiva(c, 200, 546, 112, 230);
    c.fill();
  });
  return { map, emissiveMap };
};

/** Asfalto gastado, con roderas y nieve pisada en los bordes. Va de cuneta a cuneta. */
export const asfalto = () =>
  lienzo(
    512,
    512,
    (c) => {
      c.fillStyle = '#5b5779';
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = azar(i) > 0.5 ? 'rgba(190,190,230,0.10)' : 'rgba(10,5,30,0.16)';
        c.fillRect(azar(i * 2 + 1) * 512, azar(i * 2 + 2) * 512, 2, 2);
      }
      for (const x of [120, 392]) {
        const g = c.createLinearGradient(x - 46, 0, x + 46, 0);
        g.addColorStop(0, 'rgba(24,18,48,0)');
        g.addColorStop(0.5, 'rgba(24,18,48,0.42)');
        g.addColorStop(1, 'rgba(24,18,48,0)');
        c.fillStyle = g;
        c.fillRect(x - 46, 0, 92, 512);
      }
      for (let i = 0; i < 2600; i++) {
        const lado = azar(i) ** 2.4 * 120;
        const [x, y, r] = [azar(i + 9) > 0.5 ? lado : 512 - lado, azar(i * 3 + 4) * 512, 6 + azar(i + 5) * 20];
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(232,238,255,${0.2 * (1 - lado / 120)})`);
        g.addColorStop(1, 'rgba(232,238,255,0)');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
    true,
  );

/** Relieve fino de la nieve. */
export const granoNieve = () => {
  const t = lienzo(
    256,
    256,
    (c) => {
      c.fillStyle = '#808080';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 700; i++) {
        const [x, y, r] = [azar(i * 2 + 1) * 256, azar(i * 2 + 2) * 256, 5 + azar(i + 4) * 20];
        const v = azar(i + 7) > 0.5 ? '255,255,255' : '0,0,0';
        // se repite por los bordes para que no se note el corte
        for (const dx of [-256, 0, 256])
          for (const dy of [-256, 0, 256]) {
            if (x + dx < -r || x + dx > 256 + r || y + dy < -r || y + dy > 256 + r) continue;
            const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
            g.addColorStop(0, `rgba(${v},0.13)`);
            g.addColorStop(1, `rgba(${v},0)`);
            c.fillStyle = g;
            c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
          }
      }
    },
    true,
  );
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

/** Brillo redondo para bombillas, farolas y copos. */
export const brillo = () =>
  lienzo(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });

/** Cartel de entrada a un pueblo: blanco con borde rojo. */
export const cartel = (nombre: string) =>
  lienzo(1024, 288, (c) => {
    c.fillStyle = '#fbf8f2';
    c.fillRect(0, 0, 1024, 288);
    c.strokeStyle = '#c8283c';
    c.lineWidth = 22;
    c.beginPath();
    c.roundRect(22, 22, 980, 244, 34);
    c.stroke();
    c.fillStyle = '#1b1622';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let px = 142;
    do c.font = `700 ${px--}px "DM Sans", system-ui, sans-serif`;
    while (c.measureText(nombre).width > 880);
    c.fillText(nombre, 512, 152);
  });
