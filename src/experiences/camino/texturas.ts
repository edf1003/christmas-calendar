import * as THREE from 'three';
import { azar } from '../cielo';

function lienzo(w: number, h: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  pintar(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Fachada con ventanas, unas encendidas y otras no. */
export const fachada = (cols: number, filas: number, muro: string, semilla: number, encendidas = 0.55) =>
  lienzo(cols * 32, filas * 32, (c) => {
    c.fillStyle = muro;
    c.fillRect(0, 0, cols * 32, filas * 32);
    for (let i = 0; i < cols * filas; i++) {
      const luz = azar(i * 3 + semilla) < encendidas;
      c.fillStyle = luz ? (i % 3 ? '#ffd27a' : '#ffe9b8') : 'rgba(10,8,30,0.45)';
      c.fillRect((i % cols) * 32 + 9, Math.floor(i / cols) * 32 + 7, 14, 18);
    }
  });

/** Brillo redondo para bombillas y farolas. */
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
  lienzo(512, 144, (c) => {
    c.fillStyle = '#c8283c';
    c.fillRect(0, 0, 512, 144);
    c.fillStyle = '#fbf8f2';
    c.fillRect(12, 12, 488, 120);
    c.fillStyle = '#1b1622';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let px = 72;
    do c.font = `700 ${px--}px "DM Sans", system-ui, sans-serif`;
    while (c.measureText(nombre).width > 450);
    c.fillText(nombre, 256, 76);
  });
