import { useSyncExternalStore } from 'react';

/** Sonidos sintetizados de la prórroga. Bajitos, y solo después de un toque (lo exige el iPhone). */

let ctx: AudioContext | null = null;
let salida: GainNode | null = null;
let mudo = false;
const oyentes = new Set<() => void>();

export function setMudo(v: boolean) {
  mudo = v;
  if (salida && ctx) salida.gain.setTargetAtTime(v ? 0 : 0.55, ctx.currentTime, 0.02);
  oyentes.forEach((f) => f());
}

export const useMudo = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => mudo,
  );

/** Hay que llamarla dentro de un toque: deja el sonido listo para lo que venga después. */
export function despertar() {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      salida = ctx.createGain();
      salida.gain.value = mudo ? 0 : 0.55;
      salida.connect(ctx.destination);
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function nota(f: number, dur: number, vol: number, tipo: OscillatorType = 'sine', cuando = 0, hasta = f) {
  if (!ctx || !salida) return;
  const t = ctx.currentTime + cuando;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (hasta !== f) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(salida);
  o.start(t);
  o.stop(t + dur + 0.05);
}

let ruidoBuf: AudioBuffer | null = null;
function ruido(dur: number, vol: number, freq: number, q: number, cuando = 0, ataque = 0.01) {
  if (!ctx || !salida) return;
  if (!ruidoBuf) {
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + cuando;
  const s = ctx.createBufferSource();
  s.buffer = ruidoBuf;
  s.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.setValueAtTime(vol, t + Math.max(ataque, dur * 0.4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(salida);
  s.start(t);
  s.stop(t + dur + 0.05);
}

/** Silbato de bolita: dos tonos muy juntos con el temblor de la bola. */
export function silbatazo(dur = 0.9, cuando = 0) {
  if (!ctx || !salida) return;
  const t = ctx.currentTime + cuando;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
  g.gain.setValueAtTime(0.16, t + dur - 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(salida);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 34;
  const lg = ctx.createGain();
  lg.gain.value = 95;
  lfo.connect(lg);
  for (const f of [2350, 2465]) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    lg.connect(o.frequency);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  lfo.start(t);
  lfo.stop(t + dur + 0.05);
}

/** La grada: un «¡oooh!» que sube y se apaga. */
export function grada(dur = 3, vol = 0.22) {
  ruido(dur, vol, 620, 0.7, 0, 0.45);
  ruido(dur * 0.9, vol * 0.6, 1300, 0.9, 0.08, 0.6);
}

export const foco = () => {
  nota(95, 0.25, 0.4, 'sine', 0, 42);
  ruido(0.09, 0.12, 2600, 1.2);
};
export const golpe = () => {
  nota(130, 0.22, 0.5, 'sine', 0, 48);
  ruido(0.12, 0.25, 900, 0.8);
};
export const pinganillo = () => [0, 0.16, 0.32].forEach((c) => nota(1180, 0.09, 0.09, 'square', c));
export const tic = (k = 0) => nota(620 * 2 ** (k / 12), 0.12, 0.14, 'triangle');
export const tecla = () => ruido(0.035, 0.1, 3200, 2.5);
export const rasgar = () => ruido(0.45, 0.22, 4200, 0.6, 0, 0.02);
export const rebobinar = () => {
  nota(300, 0.45, 0.05, 'sawtooth', 0, 1500);
  ruido(0.45, 0.06, 2400, 1);
};
export const latido = () => {
  nota(68, 0.16, 0.5, 'sine', 0, 46);
  nota(58, 0.2, 0.34, 'sine', 0.2, 40);
};
/** Campana de torre: parciales inarmónicos que se apagan a distinto ritmo. */
export const campana = () =>
  ([[1, 2.6, 0.22], [2.02, 1.9, 0.12], [2.74, 1.4, 0.1], [4.1, 0.8, 0.05], [5.4, 0.5, 0.03]] as const).forEach(([p, d, v]) => nota(196 * p, d, v));
/** Los cuartos: dos campanas pequeñas, din-don. */
export const cuarto = () =>
  [392, 311].forEach((f, i) => ([[1, 1.1, 0.13], [2.02, 0.7, 0.06], [2.74, 0.5, 0.04]] as const).forEach(([p, d, v]) => nota(f * p, d, v, 'sine', i * 0.34)));
/** Caja de música: un acorde desgranado. Los cuatro encajan entre sí en cualquier orden. */
export const acorde = (k = 0) =>
  [[0, 4, 7, 11, 16], [-3, 0, 4, 7, 12], [-7, -3, 0, 4, 9], [-5, -1, 2, 7, 14]][k % 4].forEach((s, i) => {
    const f = 392 * 2 ** (s / 12);
    nota(f, 3.2, 0.075, 'sine', i * 0.13);
    nota(f * 2, 1.4, 0.022, 'sine', i * 0.13);
  });
export const cohete = () => {
  ruido(0.55, 0.1, 420, 0.6);
  nota(110, 0.3, 0.2, 'sine', 0, 40);
};
/** Ronquido: el aire entra rasposo y sale silbando. */
export const ronquido = () => {
  ruido(0.95, 0.13, 170, 1.6, 0, 0.4);
  nota(74, 0.8, 0.09, 'sawtooth', 0.05, 58);
  nota(620, 0.7, 0.018, 'sine', 1.35, 430);
};
/** Subida por la chimenea. */
export const fiu = () => {
  nota(240, 0.75, 0.13, 'sine', 0, 1900);
  ruido(0.8, 0.14, 1200, 0.7, 0, 0.3);
};
