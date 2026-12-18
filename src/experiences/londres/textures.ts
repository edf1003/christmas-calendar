import * as THREE from 'three';

/** Generador pseudoaleatorio con semilla: cada edificio sale siempre igual. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function tex(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function noise(g: CanvasRenderingContext2D, w: number, h: number, amount: number, R: () => number) {
  const id = g.getImageData(0, 0, w, h);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (R() - 0.5) * amount;
    id.data[i] += n;
    id.data[i + 1] += n;
    id.data[i + 2] += n;
  }
  g.putImageData(id, 0, 0);
}

export type FacadeStyle = {
  stone: string;
  /** Proporción de ventanas encendidas. */
  lit: number;
  /** Ventanas por planta cada 10 m. */
  bays: number;
  floorH: number;
  /** Planta baja (escaparates) en metros: no se pinta, ahí va el escaparate 3D. */
  ground: number;
  /** Fachada Tudor (Liberty): entramado negro sobre blanco. */
  tudor?: boolean;
  /** Ladrillo londinense en vez de piedra. */
  brick?: boolean;
  warm?: boolean;
};

const PX = 28; // píxeles por metro

/**
 * Fachada a medida: color (map) y luz de las ventanas (emissiveMap).
 * Se pinta en metros reales para que las ventanas tengan siempre el mismo tamaño.
 */
export function facadeTextures(wM: number, hM: number, s: FacadeStyle, seed: number) {
  const R = rng(seed);
  const w = Math.max(64, Math.round(wM * PX));
  const h = Math.max(64, Math.round(hM * PX));
  const [c, g] = canvas(w, h);
  const [e, ge] = canvas(w, h);
  // luz de la calle sobre la piedra: tenue arriba, más cálida abajo
  const amb = ge.createLinearGradient(0, 0, 0, h);
  amb.addColorStop(0, 'rgba(26,24,30,1)');
  amb.addColorStop(0.6, 'rgba(44,36,32,1)');
  amb.addColorStop(1, 'rgba(92,64,40,1)');
  ge.fillStyle = amb;
  ge.fillRect(0, 0, w, h);

  // muro
  if (s.tudor) {
    g.fillStyle = '#e9e1cf';
    g.fillRect(0, 0, w, h);
  } else if (s.brick) {
    g.fillStyle = '#5a3a2c';
    g.fillRect(0, 0, w, h);
    const bh = 0.075 * PX * 1.6;
    for (let y = 0, r = 0; y < h; y += bh, r++)
      for (let x = (r % 2) * bh; x < w; x += bh * 2.6) {
        const v = 60 + R() * 40;
        g.fillStyle = `rgb(${v + 40},${v * 0.6},${v * 0.45})`;
        g.fillRect(x + 1, y + 1, bh * 2.6 - 2, bh - 2);
      }
  } else {
    g.fillStyle = s.stone;
    g.fillRect(0, 0, w, h);
    // sillares
    g.strokeStyle = 'rgba(0,0,0,.10)';
    g.lineWidth = 1;
    for (let y = 0; y < h; y += 0.55 * PX) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  }
  // manchas de hollín y lluvia que bajan desde las cornisas
  for (let i = 0; i < wM * 1.5; i++) {
    const x = R() * w;
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(20,16,12,.0)');
    gr.addColorStop(0.3 + R() * 0.4, `rgba(20,16,12,${0.08 + R() * 0.12})`);
    gr.addColorStop(1, 'rgba(20,16,12,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 4 + R() * 18, h);
  }

  // plantas y ventanas
  const top = h;
  const groundPx = s.ground * PX;
  const floors = Math.max(1, Math.floor((hM - s.ground - 1.2) / s.floorH));
  const bays = Math.max(1, Math.round((wM / 10) * s.bays));
  const bayW = w / bays;
  const winW = Math.min(bayW * 0.5, 1.3 * PX);
  for (let f = 0; f < floors; f++) {
    const fy = top - groundPx - (f + 1) * s.floorH * PX;
    const winH = Math.min(s.floorH * 0.62, 2.3) * PX * (f === floors - 1 ? 0.8 : 1);
    const wy = fy + (s.floorH * PX - winH) * 0.55;
    // imposta
    g.fillStyle = s.tudor ? '#1a1612' : 'rgba(255,240,220,.10)';
    g.fillRect(0, fy + s.floorH * PX - 3, w, s.tudor ? 6 : 3);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(0, fy + s.floorH * PX, w, 2);
    for (let b = 0; b < bays; b++) {
      const wx = b * bayW + (bayW - winW) / 2;
      const lit = R() < s.lit;
      // recerco de la ventana
      g.fillStyle = s.tudor ? '#1a1612' : 'rgba(240,230,210,.18)';
      g.fillRect(wx - 3, wy - 4, winW + 6, winH + 7);
      if (lit) {
        const warm = s.warm !== false && R() < 0.8;
        const gr = g.createLinearGradient(0, wy, 0, wy + winH);
        gr.addColorStop(0, warm ? '#ffd9a0' : '#fff0d6');
        gr.addColorStop(1, warm ? '#c9762f' : '#d7b48a');
        g.fillStyle = gr;
        g.fillRect(wx, wy, winW, winH);
        // cortina o persona al fondo
        if (R() < 0.55) {
          g.fillStyle = 'rgba(60,30,15,.55)';
          g.fillRect(wx, wy, winW * (0.2 + R() * 0.25), winH);
        }
        const k = 0.5 + R() * 0.5;
        ge.fillStyle = `rgba(${255 * k | 0},${200 * k | 0},${130 * k | 0},1)`;
        ge.fillRect(wx, wy, winW, winH);
      } else {
        const gr = g.createLinearGradient(0, wy, 0, wy + winH);
        gr.addColorStop(0, '#2b3344');
        gr.addColorStop(1, '#0c0f16');
        g.fillStyle = gr;
        g.fillRect(wx, wy, winW, winH);
        // reflejo del cielo en el cristal
        g.fillStyle = 'rgba(160,150,190,.12)';
        g.fillRect(wx, wy, winW, winH * 0.3);
      }
      // carpintería de guillotina
      g.fillStyle = s.tudor ? '#1a1612' : 'rgba(235,228,214,.7)';
      g.fillRect(wx, wy + winH * 0.5 - 1, winW, 2);
      g.fillRect(wx + winW / 2 - 1, wy, 2, winH);
      // dintel
      if (!s.tudor) {
        g.fillStyle = 'rgba(255,245,230,.16)';
        g.fillRect(wx - 6, wy - 9, winW + 12, 5);
      }
    }
  }
  if (s.tudor) {
    // entramado de madera en X y montantes
    g.strokeStyle = '#1a1612';
    g.lineWidth = 7;
    for (let x = 0; x < w; x += bayW / 2) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h - groundPx);
      g.stroke();
    }
    g.lineWidth = 5;
    for (let f = 0; f < floors; f++) {
      const y0 = top - groundPx - (f + 1) * s.floorH * PX;
      for (let x = 0; x < w; x += bayW) {
        g.beginPath();
        g.moveTo(x, y0 + s.floorH * PX);
        g.lineTo(x + bayW * 0.25, y0 + s.floorH * PX * 0.75);
        g.moveTo(x + bayW, y0 + s.floorH * PX);
        g.lineTo(x + bayW * 0.75, y0 + s.floorH * PX * 0.75);
        g.stroke();
      }
    }
  }
  // la planta baja más oscura (encima va el escaparate)
  g.fillStyle = 'rgba(10,8,6,.85)';
  g.fillRect(0, h - groundPx, w, groundPx);
  // degradado de luz: la calle ilumina la parte de abajo
  const lg = g.createLinearGradient(0, 0, 0, h);
  lg.addColorStop(0, 'rgba(0,0,0,.55)');
  lg.addColorStop(0.55, 'rgba(0,0,0,.15)');
  lg.addColorStop(0.85, 'rgba(255,170,90,.10)');
  lg.addColorStop(1, 'rgba(255,170,90,.18)');
  g.fillStyle = lg;
  g.fillRect(0, 0, w, h);
  noise(g, w, h, 16, R);
  return { map: tex(c), emissiveMap: tex(e) };
}

const SHOP_WORDS = ['TAILORS', 'JEWELLERS', 'BOOKS', 'CHOCOLATES', 'TEA & COFFEE', 'GIFTS', 'PERFUMERY', 'SHIRTMAKERS', 'TOYS', 'FLORIST', 'BAKERY', 'GALLERY'];

/** Escaparate iluminado: interior cálido con objetos y rótulo dorado. */
export function shopTexture(wM: number, seed: number, hue: string) {
  const R = rng(seed);
  const w = Math.max(64, Math.round(wM * 40));
  const h = 160;
  const [c, g] = canvas(w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, hue);
  gr.addColorStop(1, '#5a2a10');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  // focos del techo
  for (let x = 20; x < w; x += 46) {
    const r = g.createRadialGradient(x, 6, 0, x, 6, 50);
    r.addColorStop(0, 'rgba(255,255,240,.9)');
    r.addColorStop(1, 'rgba(255,255,240,0)');
    g.fillStyle = r;
    g.fillRect(x - 50, 0, 100, 60);
  }
  // objetos: maniquíes, cajas, botellas, árbol
  for (let x = 10; x < w - 20; x += 24 + R() * 30) {
    const k = R();
    g.fillStyle = `rgba(${40 + R() * 60 | 0},${20 + R() * 30 | 0},${15 + R() * 20 | 0},.85)`;
    if (k < 0.3) {
      g.beginPath();
      g.ellipse(x, h - 98, 6, 7, 0, 0, 7);
      g.fill();
      g.fillRect(x - 9, h - 90, 18, 60);
    } else if (k < 0.6) {
      g.fillStyle = ['#a8242c', '#1f5a3a', '#d6b45c', '#efe6d6'][(R() * 4) | 0];
      const bw = 14 + R() * 18;
      g.fillRect(x, h - 40 - bw * 0.6, bw, bw * 0.6 + 10);
      g.fillStyle = '#e9c46a';
      g.fillRect(x + bw / 2 - 1.5, h - 40 - bw * 0.6, 3, bw * 0.6 + 10);
    } else if (k < 0.8) {
      for (let i = 0; i < 4; i++) g.fillRect(x + i * 6, h - 70 - R() * 10, 4, 34);
    } else {
      g.fillStyle = '#1e4a2a';
      g.beginPath();
      g.moveTo(x, h - 30);
      g.lineTo(x + 16, h - 110);
      g.lineTo(x + 32, h - 30);
      g.fill();
      for (let i = 0; i < 8; i++) {
        g.fillStyle = '#ffe2a0';
        g.fillRect(x + 6 + R() * 20, h - 40 - R() * 60, 2, 2);
      }
    }
  }
  // mostrador
  g.fillStyle = 'rgba(30,15,8,.8)';
  g.fillRect(0, h - 30, w, 30);
  // reflejo diagonal en el cristal
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.beginPath();
  g.moveTo(w * 0.2, 0);
  g.lineTo(w * 0.35, 0);
  g.lineTo(w * 0.15, h);
  g.lineTo(0, h);
  g.fill();
  const t = tex(c);
  return { tex: t, name: SHOP_WORDS[(R() * SHOP_WORDS.length) | 0] };
}

/** Rótulo de tienda: letras doradas sobre fondo oscuro. */
export function signTexture(text: string, bg = '#141a16') {
  const [c, g] = canvas(512, 64);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#d9b56a';
  g.font = '600 34px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 34);
  return tex(c);
}

/** Halo radial para luces y charcos de luz. */
let glowTex: THREE.Texture | null = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const [c, g] = canvas(128, 128);
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.15, 'rgba(255,255,255,.75)');
  r.addColorStop(0.45, 'rgba(255,255,255,.18)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  glowTex = tex(c);
  return glowTex;
}

/** Asfalto mojado: rugosidad irregular para que el reflejo se rompa en charcos. */
let asphalt: { rough: THREE.Texture; map: THREE.Texture } | null = null;
export function asphaltTextures() {
  if (asphalt) return asphalt;
  const R = rng(42);
  const s = 512;
  const [c, g] = canvas(s, s);
  g.fillStyle = '#7a7a7a';
  g.fillRect(0, 0, s, s);
  // charcos: zonas lisas (oscuras en el mapa de rugosidad)
  for (let i = 0; i < 26; i++) {
    const x = R() * s, y = R() * s, r = 20 + R() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,.95)');
    gr.addColorStop(0.7, 'rgba(0,0,0,.6)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, r, r * (0.4 + R() * 0.5), R() * 3, 0, 7);
    g.fill();
  }
  noise(g, s, s, 90, R);
  const rough = tex(c, false);
  rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
  const [m, gm] = canvas(s, s);
  gm.fillStyle = '#3a393e';
  gm.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) {
    const v = 45 + R() * 40;
    gm.fillStyle = `rgb(${v},${v},${v + 3})`;
    gm.fillRect(R() * s, R() * s, 1 + R() * 2, 1 + R() * 2);
  }
  const map = tex(m);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  asphalt = { rough, map };
  return asphalt;
}

/** Losas de acera. */
let paving: THREE.Texture | null = null;
export function pavingTexture() {
  if (paving) return paving;
  const R = rng(7);
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#4a4744';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64)
    for (let x = 0; x < 256; x += 64) {
      const v = 60 + R() * 20;
      g.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
      g.fillRect(x + 1, y + 1, 62, 62);
    }
  noise(g, 256, 256, 18, R);
  paving = tex(c);
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
  return paving;
}

/** Pantallas de Piccadilly: el contenido lo anima un shader; aquí solo la retícula de LEDs. */
export function ledTexture() {
  const [c, g] = canvas(64, 64);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 4) {
    g.fillStyle = '#fff';
    g.fillRect(x, y, 3, 3);
  }
  const t = tex(c, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Fachada de Fortnum & Mason: ventanas como calendario de Adviento numeradas. */
export function adventTexture() {
  const R = rng(5);
  const w = 1024, h = 640;
  const [c, g] = canvas(w, h);
  const [e, ge] = canvas(w, h);
  g.fillStyle = '#b9a98c';
  g.fillRect(0, 0, w, h);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, w, h);
  let n = 1;
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 8; col++) {
      const x = 40 + col * 120, y = 60 + row * 185, ww = 80, hh = 130;
      g.fillStyle = '#86c9b3';
      g.fillRect(x - 8, y - 8, ww + 16, hh + 16);
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      gr.addColorStop(0, '#ffe7b0');
      gr.addColorStop(1, '#d8823a');
      g.fillStyle = gr;
      g.fillRect(x, y, ww, hh);
      // escena del escaparate
      g.fillStyle = ['#a3212b', '#1f5a3a', '#e9c46a'][(R() * 3) | 0];
      g.fillRect(x + 10, y + hh - 40, ww - 20, 30);
      g.fillStyle = 'rgba(80,30,10,.85)';
      g.font = '600 40px Georgia, serif';
      g.textAlign = 'center';
      g.fillText(String(n++), x + ww / 2, y + 55);
      ge.fillStyle = '#ffd59a';
      ge.fillRect(x, y, ww, hh);
      ge.fillStyle = '#000';
      ge.font = '600 40px Georgia, serif';
      ge.textAlign = 'center';
      ge.fillText(String(n - 1), x + ww / 2, y + 55);
    }
  noise(g, w, h, 14, R);
  return { map: tex(c), emissiveMap: tex(e) };
}

/** Fachada dorada del Parlamento: arcos góticos verticales iluminados desde abajo. */
export function gothicTexture(gold = true) {
  const R = rng(11);
  const w = 1024, h = 256;
  const [c, g] = canvas(w, h);
  const [e, ge] = canvas(w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, gold ? '#8a6a35' : '#7a7468');
  gr.addColorStop(1, gold ? '#e8b866' : '#c9c0ac');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  const eg = ge.createLinearGradient(0, 0, 0, h);
  eg.addColorStop(0, gold ? '#3a2a10' : '#111');
  eg.addColorStop(1, gold ? '#b88838' : '#444');
  ge.fillStyle = eg;
  ge.fillRect(0, 0, w, h);
  for (let x = 4; x < w; x += 16) {
    g.fillStyle = 'rgba(60,35,10,.55)';
    g.fillRect(x, 20, 3, h - 30);
    ge.fillStyle = '#000';
    ge.fillRect(x, 20, 3, h - 30);
  }
  for (let x = 10; x < w; x += 32)
    for (let y = 40; y < h - 30; y += 70) {
      g.fillStyle = R() < 0.3 ? 'rgba(255,220,150,.9)' : 'rgba(30,20,10,.7)';
      g.beginPath();
      g.moveTo(x, y + 40);
      g.lineTo(x, y + 10);
      g.quadraticCurveTo(x + 6, y, x + 12, y + 10);
      g.lineTo(x + 12, y + 40);
      g.fill();
    }
  noise(g, w, h, 12, R);
  const m = tex(c), em = tex(e);
  m.wrapS = em.wrapS = THREE.RepeatWrapping;
  return { map: m, emissiveMap: em };
}

/** Esfera del reloj. */
export function clockTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#f7efd8';
  g.beginPath();
  g.arc(128, 128, 120, 0, 7);
  g.fill();
  g.strokeStyle = '#2a1c0c';
  g.lineWidth = 6;
  g.stroke();
  for (let k = 0; k < 60; k++) {
    const a = (k / 60) * Math.PI * 2;
    const r0 = k % 5 ? 104 : 92;
    g.lineWidth = k % 5 ? 2 : 6;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    g.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112);
    g.stroke();
  }
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(128, 128);
  g.lineTo(128 + 52, 128 - 22);
  g.moveTo(128, 128);
  g.lineTo(128 - 8, 128 - 88);
  g.stroke();
  return tex(c);
}

/** Fotos del viaje para el marco que aparece en algunas paradas. */
export function loadPhoto(src: string) {
  const t = new THREE.TextureLoader().load(src);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Cara de una torre de Tower Bridge: sillería clara, impostas, ventanas ojivales por pisos (algunas encendidas). */
export function towerBridgeTexture() {
  const R = rng(29);
  const w = 512, h = 1536;
  const [c, g] = canvas(w, h);
  const [e, ge] = canvas(w, h);
  g.fillStyle = '#cdb594';
  g.fillRect(0, 0, w, h);
  ge.fillStyle = '#000';
  ge.fillRect(0, 0, w, h);
  // sillería: hiladas con juntas y tono variable por piedra
  for (let y = 0; y < h; y += 18) {
    const off = (y / 18) % 2 ? 0 : 22;
    for (let x = -off; x < w; x += 44) {
      const l = 70 + R() * 14;
      g.fillStyle = `hsl(36, ${22 + R() * 10}%, ${l}%)`;
      g.fillRect(x + 1, y + 1, 42, 16);
    }
  }
  // esquinas más oscuras (sombra de los torreones)
  for (const [x0, dir] of [[0, 1], [w, -1]] as const) {
    const gr = g.createLinearGradient(x0, 0, x0 + dir * 70, 0);
    gr.addColorStop(0, 'rgba(60,40,20,.55)');
    gr.addColorStop(1, 'rgba(60,40,20,0)');
    g.fillStyle = gr;
    g.fillRect(dir > 0 ? 0 : w - 70, 0, 70, h);
  }
  // pisos: imposta + pareja de ventanas ojivales con parteluz
  const floors = 7;
  for (let f = 0; f < floors; f++) {
    const y0 = 110 + f * 195;
    g.fillStyle = 'rgba(90,64,36,.85)';
    g.fillRect(0, y0 - 16, w, 10);
    g.fillStyle = 'rgba(255,240,210,.5)';
    g.fillRect(0, y0 - 18, w, 3);
    const big = f === 2 || f === 5;
    const ww = big ? 66 : 46, wh = big ? 140 : 112;
    for (const cx of [w * 0.33, w * 0.67]) {
      const lit = R() < 0.55;
      const draw = (ctx: CanvasRenderingContext2D, fill: string) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(cx - ww / 2, y0 + wh);
        ctx.lineTo(cx - ww / 2, y0 + ww * 0.55);
        ctx.quadraticCurveTo(cx - ww / 2, y0, cx, y0 - ww * 0.1);
        ctx.quadraticCurveTo(cx + ww / 2, y0, cx + ww / 2, y0 + ww * 0.55);
        ctx.lineTo(cx + ww / 2, y0 + wh);
        ctx.closePath();
        ctx.fill();
      };
      // derrame de piedra alrededor
      g.save();
      g.translate(0, 0);
      draw(g, 'rgba(110,80,46,.9)');
      g.restore();
      g.save();
      g.translate(cx, y0 + wh / 2);
      g.scale(0.82, 0.9);
      g.translate(-cx, -(y0 + wh / 2));
      draw(g, lit ? '#ffcf86' : '#1d1a22');
      if (lit) draw(ge, '#ffbf6a');
      g.restore();
      g.fillStyle = 'rgba(70,50,30,.9)';
      g.fillRect(cx - 2, y0 + 8, 4, wh - 8);
      g.fillRect(cx - ww / 2, y0 + wh * 0.55, ww, 3);
    }
  }
  noise(g, w, h, 14, R);
  const m = tex(c), em = tex(e);
  return { map: m, emissiveMap: em };
}

/** Celosía de las pasarelas altas: azul con diagonales en X y remaches. */
export function latticeTexture() {
  const [c, g] = canvas(512, 64);
  g.fillStyle = '#5f97b8';
  g.fillRect(0, 0, 512, 64);
  g.strokeStyle = '#2f5a74';
  g.lineWidth = 5;
  for (let x = 0; x < 512; x += 32) {
    g.beginPath();
    g.moveTo(x, 6);
    g.lineTo(x + 32, 58);
    g.moveTo(x + 32, 6);
    g.lineTo(x, 58);
    g.stroke();
  }
  g.fillStyle = '#3c6f8e';
  g.fillRect(0, 0, 512, 7);
  g.fillRect(0, 57, 512, 7);
  for (let x = 0; x < 512; x += 32) g.fillRect(x - 2, 0, 4, 64);
  const t = tex(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
