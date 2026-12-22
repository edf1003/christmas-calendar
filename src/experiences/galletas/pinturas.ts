import * as THREE from 'three';
import { azar } from '../cielo';

function lienzo(w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void, repetir?: [number, number]) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  pintar(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repetir);
  }
  return t;
}

/** Tablones con veta. */
export const madera = (repetir: [number, number]) =>
  lienzo(
    1024,
    512,
    (c) => {
      for (let t = 0; t < 4; t++) {
        c.fillStyle = ['#b9794a', '#ad6d40', '#c08253', '#b27245'][t];
        c.fillRect(0, t * 128, 1024, 128);
        for (let i = 0; i < 46; i++) {
          const y = t * 128 + azar(i + t * 60) * 128;
          c.strokeStyle = `rgba(${azar(i + 5) > 0.4 ? '80,38,20' : '235,180,130'},${0.08 + azar(i + 7) * 0.16})`;
          c.lineWidth = 1 + azar(i + 8) * 2.5;
          c.beginPath();
          c.moveTo(0, y);
          c.bezierCurveTo(340, y + (azar(i) - 0.5) * 16, 680, y - (azar(i) - 0.5) * 16, 1024, y);
          c.stroke();
        }
        c.fillStyle = 'rgba(50,22,18,0.6)';
        c.fillRect(0, t * 128, 1024, 3);
      }
    },
    repetir,
  );

/** Azulejo artesano: cada pieza con su tono y su brillo. */
export const azulejo = (repetir: [number, number]) =>
  lienzo(
    768,
    384,
    (c) => {
      c.fillStyle = '#e8e2d6';
      c.fillRect(0, 0, 768, 384);
      for (let f = 0; f < 6; f++) {
        for (let k = -1; k < 6; k++) {
          const x = k * 128 + (f % 2 ? 64 : 0);
          const n = ((k + 6) % 6) * 7 + f * 31;
          const l = 56 + azar(n) * 7;
          const g = c.createLinearGradient(x, f * 64, x + 90, f * 64 + 64);
          g.addColorStop(0, `hsl(158 17% ${l + 8}%)`);
          g.addColorStop(0.5, `hsl(162 18% ${l}%)`);
          g.addColorStop(1, `hsl(168 20% ${l - 5}%)`);
          c.fillStyle = g;
          c.beginPath();
          c.roundRect(x + 3, f * 64 + 3, 122, 58, 6);
          c.fill();
        }
      }
    },
    repetir,
  );

/** Lo que se ve por la ventana: noche nevada con la catedral. */
export const vistaNoche = () =>
  lienzo(512, 640, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#141a4a');
    g.addColorStop(0.7, '#51488c');
    g.addColorStop(1, '#9a6a98');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 640);
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(392, 120, 34, 0, 7);
    c.fill();
    c.fillStyle = '#29235a';
    // agujas
    for (const x of [150, 250]) {
      c.beginPath();
      c.moveTo(x - 27, 560);
      c.lineTo(x - 27, 390);
      c.lineTo(x, 230);
      c.lineTo(x + 27, 390);
      c.lineTo(x + 27, 560);
      c.fill();
    }
    c.fillRect(170, 420, 70, 140);
    for (let i = 0; i < 7; i++) {
      const x = i * 82 - 20;
      const y = 470 + azar(i + 2) * 50;
      c.fillStyle = '#332a66';
      c.beginPath();
      c.moveTo(x, 640);
      c.lineTo(x, y + 40);
      c.lineTo(x + 45, y);
      c.lineTo(x + 90, y + 40);
      c.lineTo(x + 90, 640);
      c.fill();
      c.strokeStyle = '#dfe4fb';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(x - 3, y + 41);
      c.lineTo(x + 45, y - 1);
      c.lineTo(x + 93, y + 41);
      c.stroke();
      c.fillStyle = '#ffc36a';
      c.fillRect(x + 22, y + 58, 15, 20);
      if (i % 2) c.fillRect(x + 54, y + 58, 15, 20);
    }
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      c.beginPath();
      c.arc(azar(i * 2 + 1) * 512, azar(i * 2 + 2) * 640, 1 + azar(i) * 3, 0, 7);
      c.fill();
    }
  });

/** Rayas de bastón de caramelo; se enroscan solas al ponerlas en un tubo. */
export const baston = () =>
  lienzo(
    64,
    64,
    (c) => {
      c.fillStyle = '#fff8ee';
      c.fillRect(0, 0, 64, 64);
      c.strokeStyle = '#d6384f';
      c.lineWidth = 21;
      for (const d of [-64, 0, 64]) {
        c.beginPath();
        c.moveTo(d - 10, 74);
        c.lineTo(d + 74, -10);
        c.stroke();
      }
    },
    [7, 1],
  );

/** Espiral de piruleta. */
export const espiral = (color: string) =>
  lienzo(256, 256, (c) => {
    c.fillStyle = '#fff8ee';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = color;
    c.lineWidth = 17;
    c.beginPath();
    for (let a = 0; a < 23; a += 0.1) c.lineTo(128 + Math.cos(a) * a * 5.6, 128 + Math.sin(a) * a * 5.6);
    c.stroke();
  });

/** Nombre escrito con glaseado. */
export const nombre = (texto: string) =>
  lienzo(512, 160, (c) => {
    c.font = '600 104px "Fraunces", Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineWidth = 26;
    c.strokeStyle = '#fff8ec';
    c.strokeText(texto, 256, 84);
    c.fillStyle = '#7a3b1c';
    c.fillText(texto, 256, 84);
  });
