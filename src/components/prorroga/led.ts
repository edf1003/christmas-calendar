/** Panel de LED: convierte un texto en una matriz de puntos y la pinta. Sirve para el DOM y como textura 3D. */

export type Matriz = Float32Array;

export function matriz(texto: string, cols: number, filas: number, alto = 1): Matriz {
  const m = new Float32Array(cols * filas);
  if (!texto) return m;
  const k = 4;
  const c = document.createElement('canvas');
  c.width = cols * k;
  c.height = filas * k;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  let px = filas * k * 1.12 * alto;
  const fuente = () => (g.font = `700 ${px}px "DM Sans", Arial, sans-serif`);
  fuente();
  const ancho = g.measureText(texto).width;
  if (ancho > cols * k * 0.92) {
    px *= (cols * k * 0.92) / ancho;
    fuente();
  }
  const b = g.measureText(texto);
  g.fillText(texto, c.width / 2, c.height / 2 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let y = 0; y < filas; y++) {
    for (let x = 0; x < cols; x++) {
      let s = 0;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) s += d[((y * k + j) * c.width + x * k + i) * 4 + 3];
      m[y * cols + x] = s / (k * k * 255) > 0.46 ? 1 : 0;
    }
  }
  return m;
}

const ruido = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** De un texto a otro los puntos cambian sueltos, no todos a la vez. `p` va de 0 a 1. */
export function mezclar(a: Matriz, b: Matriz, p: number): Matriz {
  const m = new Float32Array(b.length);
  for (let i = 0; i < b.length; i++) m[i] = p >= 1 || ruido(i) < p ? b[i] : a[i];
  return m;
}

export function pintarLed(g: CanvasRenderingContext2D, W: number, H: number, m: Matriz, cols: number, filas: number, color = '#7dffb0', fondo = '#07120e') {
  g.fillStyle = fondo;
  g.fillRect(0, 0, W, H);
  const p = Math.min(W / cols, H / filas);
  const ox = (W - p * cols) / 2;
  const oy = (H - p * filas) / 2;
  for (const encendido of [false, true]) {
    g.beginPath();
    for (let i = 0; i < m.length; i++) {
      if (m[i] > 0.5 !== encendido) continue;
      const x = ox + ((i % cols) + 0.5) * p;
      const y = oy + (Math.floor(i / cols) + 0.5) * p;
      const r = p * (encendido ? 0.44 : 0.26);
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
    g.fillStyle = encendido ? color : 'rgba(150, 255, 200, 0.09)';
    g.fill();
  }
}
