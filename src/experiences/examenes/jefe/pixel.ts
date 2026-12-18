/* Pixel art del combate: sprites generados por código (con contorno y sombreado) y la escena. */

export const SCENE_W = 192;
export const SCENE_H = 128;

type Grid = (string | null)[][];

function grid(w: number, h: number): Grid {
  return Array.from({ length: h }, () => Array<string | null>(w).fill(null));
}

/** Contorno de 1 px alrededor de todo lo pintado. */
function outline(g: Grid, color: string) {
  const h = g.length, w = g[0].length;
  const out = g.map((r) => r.slice());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (g[y][x]) continue;
      const n = (yy: number, xx: number) => yy >= 0 && yy < h && xx >= 0 && xx < w && g[yy][xx] && g[yy][xx] !== color;
      if (n(y - 1, x) || n(y + 1, x) || n(y, x - 1) || n(y, x + 1)) out[y][x] = color;
    }
  return out;
}

function toCanvas(g: Grid) {
  const h = g.length, w = g[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const col = g[y][x];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  return c;
}

/** Silueta blanca del sprite, para el destello al recibir un golpe. */
export function whiteOf(src: HTMLCanvasElement) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

const OUT = '#16101c';

/* ─────────────── Emma, de espaldas (gorro gris, pelo largo castaño, plumífero oscuro) ─────────────── */

export function emmaSprite() {
  const W = 44, H = 46;
  const g = grid(W, H);
  const cx = 22;
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
  };
  // plumífero: hombros que se ensanchan, costuras horizontales, luz por la izquierda
  for (let y = 27; y < H; y++) {
    const hw = Math.min(20, 9 + (y - 27) * 1.2);
    for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) {
      const u = (x - (cx - hw)) / (2 * hw);
      let c = u < 0.18 ? '#4a4f66' : u > 0.82 ? '#1c1e28' : '#2c2f3e';
      if ((y - 29) % 5 === 0) c = u < 0.18 ? '#363a4e' : '#191b24';
      else if ((y - 29) % 5 === 1 && u > 0.2 && u < 0.8) c = '#353949';
      set(x, y, c);
    }
  }
  // pelo largo por la espalda: melena que se abre sobre los hombros, mechones verticales y brillo
  for (let y = 12; y < 42; y++) {
    const t = (y - 12) / 30;
    const hw = 9.5 + Math.sin(Math.min(1, t * 1.6) * Math.PI * 0.5) * 3.2 - Math.max(0, t - 0.75) * 10;
    const wave = Math.round(Math.sin(y * 0.35) * 0.6);
    for (let x = Math.round(cx - hw) + wave; x <= Math.round(cx + hw) + wave; x++) {
      const u = (x - (cx - hw) - wave) / (2 * hw);
      // puntas irregulares
      if (y > 36 && ((x * 7) % 5) < (y - 36)) continue;
      let c = '#6b3d22';
      const strand = (x + Math.floor(y / 9)) % 4;
      if (strand === 0) c = '#55301a';
      if (strand === 2 && u > 0.3 && u < 0.7) c = '#7a4728';
      if (u < 0.2) c = strand === 0 ? '#7a4728' : '#94603a'; // luz por la izquierda
      if (u > 0.86) c = '#45250f';
      if (y > 16 && y < 22 && u > 0.3 && u < 0.55 && strand !== 0) c = '#9a6640'; // brillo de la coronilla
      set(x, y, c);
    }
  }
  // gorro de lana gris con vuelta de canalé
  for (let y = 1; y <= 15; y++)
    for (let x = cx - 11; x <= cx + 11; x++) {
      const dx = x - cx, dy = y - 12;
      if (y <= 11 && dx * dx / 110 + dy * dy / 115 > 1) continue;
      if (y > 11 && Math.abs(dx) > 10.5) continue;
      let c = '#7d7f88';
      if (y > 11) c = x % 2 ? '#8b8d96' : '#666872';
      else if (dx < -4 && dy < -3) c = '#a2a4ae';
      else if (dx > 5) c = '#5e606a';
      else if ((x + y) % 7 === 0) c = '#72747d';
      set(x, y, c);
    }
  // orejitas asomando bajo el gorro
  set(cx - 11, 15, '#e7b48f');
  set(cx + 11, 15, '#d39c78');
  set(cx - 11, 16, '#d39c78');
  return toCanvas(outline(g, OUT));
}

/* ─────────────── CONTABILIDAD: calculadora monstruo con corona ─────────────── */

export function bossSprite(blink = false, angry = 0) {
  const W = 62, H = 70;
  const g = grid(W, H);
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c;
  };
  const rect = (x0: number, y0: number, w: number, h: number, c: string | ((x: number, y: number) => string)) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, typeof c === 'string' ? c : c(x, y));
  };
  const L = 9, T = 13, BW = 44, BH = 54;
  // brazos (detrás del cuerpo)
  for (let i = 0; i < 9; i++) {
    set(L - 1 - Math.floor(i * 0.7), T + 26 + i, '#3b3350');
    set(L - 2 - Math.floor(i * 0.7), T + 26 + i, '#3b3350');
    set(L + BW + Math.floor(i * 0.7), T + 26 + i, '#3b3350');
    set(L + BW + 1 + Math.floor(i * 0.7), T + 26 + i, '#3b3350');
  }
  // lápiz en la mano izquierda
  for (let i = 0; i < 12; i++) {
    set(L - 9 + Math.floor(i * 0.4), T + 33 - i, '#f2c14e');
    set(L - 8 + Math.floor(i * 0.4), T + 33 - i, '#d9a32e');
  }
  set(L - 5, T + 21, '#f4d6b0');
  set(L - 4, T + 20, '#333');
  rect(L - 9, T + 33, 3, 3, '#e8e2f4');
  // libro de cuentas en la derecha
  rect(L + BW + 3, T + 32, 11, 13, (x) => (x === L + BW + 3 ? '#4a1822' : '#8a2e3c'));
  rect(L + BW + 5, T + 35, 7, 1, '#e7c477');
  rect(L + BW + 5, T + 38, 7, 1, '#e7c477');
  rect(L + BW + 3, T + 32, 2, 4, '#e8e2f4');
  // cuerpo con esquinas redondeadas y volumen
  for (let y = T; y < T + BH; y++)
    for (let x = L; x < L + BW; x++) {
      const cx = Math.min(x - L, L + BW - 1 - x), cy = Math.min(y - T, T + BH - 1 - y);
      if (cx < 4 && cy < 4 && (4 - cx) ** 2 + (4 - cy) ** 2 > 18) continue;
      const u = (x - L) / BW;
      let c = '#3b3350';
      if (u < 0.1) c = '#5a4f78';
      else if (u > 0.9) c = '#28223a';
      if (y > T + BH - 4) c = '#231d33';
      if (y === T + 1 && u > 0.1 && u < 0.9) c = '#6a5e8a';
      set(x, y, c);
    }
  // corona dorada con gemas
  rect(L + 8, T - 4, BW - 16, 4, (x) => ((x - L) % 3 ? '#f2c14e' : '#d9a32e'));
  for (const k of [0, 1, 2, 3, 4]) {
    const px = L + 9 + k * 6.5;
    for (let i = 0; i < 6; i++) for (let j = -Math.floor((6 - i) / 2); j <= Math.floor((6 - i) / 2); j++) set(Math.round(px + j), T - 5 - i, i < 2 ? '#d9a32e' : '#f2c14e');
  }
  for (const k of [1, 3]) set(Math.round(L + 9 + k * 6.5), T - 3, '#e2475b');
  set(L + 22, T - 3, '#4bb3e8');
  // pantalla LCD con ojos enfadados
  const DX = L + 5, DY = T + 5, DW = BW - 10, DH = 17;
  rect(DX - 1, DY - 1, DW + 2, DH + 2, '#1e1a2a');
  rect(DX, DY, DW, DH, (x, y) => ((x + y) % 2 ? '#a8d098' : '#9cc48a'));
  for (const s of [-1, 1]) {
    const ex = DX + DW / 2 + s * 8, ey = DY + 10;
    if (blink) rect(Math.round(ex - 4), ey, 8, 1, '#1d2a1a');
    else
      for (let y = -3; y <= 3; y++)
        for (let x = -3; x <= 3; x++) if (x * x / 9 + y * y / 10 <= 1) set(Math.round(ex + x), ey + y, x * s < -1 && y < 0 ? '#3a5a32' : '#1d2a1a');
    // cejas en diagonal (más inclinadas cuanto más enfadado)
    for (let i = 0; i < 7; i++) set(Math.round(ex - s * 3 + s * i), Math.round(DY + 3 + (i * (0.5 + angry * 0.2)) * 1) , '#1d2a1a');
  }
  // teclas: 4 × 5, la última columna naranja y la de borrar roja
  for (let r = 0; r < 5; r++)
    for (let k = 0; k < 4; k++) {
      const x0 = L + 5 + k * 9, y0 = T + 27 + r * 5;
      const base = k === 3 ? '#f08a4b' : r === 4 && k === 0 ? '#e2475b' : '#d9d4e8';
      const dark = k === 3 ? '#b85a26' : r === 4 && k === 0 ? '#9a2236' : '#9a94ae';
      rect(x0, y0, 7, 3, base);
      rect(x0, y0 + 3, 7, 1, dark);
      set(x0, y0, '#ffffff');
    }
  return toCanvas(outline(g, OUT));
}

/* ─────────────── Fondo: aula de examen al atardecer, con estanterías y plataformas ─────────────── */

export function backgroundCanvas() {
  const c = document.createElement('canvas');
  c.width = SCENE_W;
  c.height = SCENE_H;
  const g = c.getContext('2d')!;
  // cielo con bandas tramadas (como en las consolas)
  const bands = ['#24133a', '#2f1846', '#3d1d52', '#53275e', '#6e3466', '#8c446a', '#b05a6c', '#d6786c', '#efa077'];
  const bandH = 66 / bands.length;
  bands.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(0, Math.floor(i * bandH), SCENE_W, Math.ceil(bandH) + 1);
    if (i < bands.length - 1) {
      g.fillStyle = bands[i + 1];
      for (let x = 0; x < SCENE_W; x += 2) g.fillRect(x + (i % 2), Math.floor((i + 1) * bandH) - 1, 1, 1);
    }
  });
  // estrellas
  for (let i = 0; i < 30; i++) {
    g.fillStyle = i % 4 ? 'rgba(255,240,220,.7)' : '#fff';
    g.fillRect((i * 53) % SCENE_W, (i * 29) % 30, 1, 1);
  }
  // ventanales del aula
  for (let x = 8; x < SCENE_W; x += 46) {
    g.fillStyle = '#1a1026';
    g.fillRect(x, 10, 30, 40);
    g.fillStyle = 'rgba(255,200,150,.12)';
    g.fillRect(x + 2, 12, 12, 36);
    g.fillRect(x + 16, 12, 12, 36);
    g.fillStyle = '#1a1026';
    g.fillRect(x, 28, 30, 2);
  }
  // estanterías de la biblioteca al fondo
  g.fillStyle = '#21152c';
  g.fillRect(0, 50, SCENE_W, 22);
  const hues = ['#5a3a4a', '#3a4a5e', '#5e5236', '#3e5a48', '#6a3a32', '#4a3a62'];
  for (let row = 0; row < 2; row++)
    for (let x = 1; x < SCENE_W - 2; ) {
      const w = 2 + ((x * 7 + row) % 3);
      const h = 7 + ((x * 13) % 3);
      g.fillStyle = hues[(x + row * 3) % hues.length];
      g.fillRect(x, 52 + row * 10 + (9 - h), w, h);
      x += w + ((x % 11) === 0 ? 3 : 0);
    }
  g.fillStyle = '#140c1c';
  g.fillRect(0, 61, SCENE_W, 1);
  g.fillRect(0, 71, SCENE_W, 1);
  // suelo en damero
  for (let y = 72; y < SCENE_H; y += 6)
    for (let x = 0; x < SCENE_W; x += 12) {
      g.fillStyle = ((x / 12 + y / 6) | 0) % 2 ? '#3a2744' : '#33223c';
      g.fillRect(x - ((y / 6) % 2) * 6, y, 12, 6);
    }
  g.fillStyle = 'rgba(0,0,0,.25)';
  g.fillRect(0, 72, SCENE_W, 2);
  // plataformas
  const plat = (cx: number, cy: number, rx: number, ry: number) => {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d > 1) continue;
        g.fillStyle = d > 0.72 ? '#7a6890' : y < 0 ? '#5e4e74' : '#4a3c5e';
        g.fillRect(cx + x, cy + y, 1, 1);
      }
  };
  plat(142, 70, 32, 7);
  plat(50, 120, 40, 9);
  return c;
}
