import * as THREE from 'three';

/**
 * Guion del árbitro (docs/prorroga.md, apartado 2). Un solo reloj `t`, en segundos, decide todo:
 * postura, cartel, cámara, sonido y subtítulos. Aquí no hay React: dado `t`, sale la postura.
 */

export const T = {
  focos: [0.35, 0.7, 1.05, 1.4],
  corre: 1.4,
  frena: 3.4,
  quieto: 4.0,
  pita: 4.5,
  finPita: 5.7,
  saca: 6.2,
  frente: 7.3,
  arriba: 8.1,
  siete: 8.4,
  pinganillo: 11.2,
  oreja: 11.7,
  lanza: 13.7,
  dibuja: 14.1,
  entra: 15.2,
  var: 15.9,
  caza: 16.7,
  levanta: 17.15,
  ocho: 17.5,
  baila: 18.1,
  finBaile: 21.2,
  pita2: 21.7,
  senala: 22.5,
  fin: 23.6,
} as const;

type V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** 0 antes de `a`, 1 después de `b`, suave en medio. */
export const tramo = (t: number, a: number, b: number) => {
  const x = c01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Igual, pero se pasa un poco y vuelve: para lo que tiene peso. */
export const rebote = (t: number, a: number, b: number, s = 1.7) => {
  const x = c01((t - a) / (b - a)) - 1;
  return t <= a ? 0 : 1 + (s + 1) * x ** 3 + s * x * x;
};
/** Golpe que sube y baja en `d` segundos a partir de `a`. */
export const pulso = (t: number, a: number, d: number) => (t < a || t > a + d ? 0 : Math.sin(((t - a) / d) * Math.PI));

export type Postura = {
  x: number;
  salto: number;
  agacha: number;
  giro: number;
  inclina: number;
  ladea: number;
  marcha: number;
  fase: number;
  manoD: V;
  manoI: V;
  cabeza: [number, number, number];
  cejas: number;
  ojos: number;
  boca: number;
  mofletes: number;
  silbato: number;
  cartel: { pos: V; rot: [number, number, number]; escala: number };
  recuadro: number;
};

/** Medio ancho y borde inferior del cartel, donde agarran las manos. */
export const AGARRE = { x: 0.5, y: -0.38 };

const DESCANSO_D = v(-0.42, 0.84, 0.1);
const DESCANSO_I = v(0.42, 0.84, 0.1);
const BOCA = v(-0.05, 1.67, 0.36);

export function postura(t: number): Postura {
  const corre = tramo(t, T.corre, T.corre + 0.2) * (1 - tramo(t, T.frena, T.frena + 0.25));
  const avance = c01((t - T.corre) / (T.quieto - 0.1 - T.corre));
  const x = -7.5 * (1 - avance) ** 1.75;
  const fase = (t - T.corre) * 13;
  const derrape = pulso(t, T.frena, 0.7);

  // baile del +8
  const baile = tramo(t, T.baila, T.baila + 0.25) * (1 - tramo(t, T.finBaile - 0.3, T.finBaile));
  const ritmo = (t - T.baila) * Math.PI * 2 * 1.05;
  const bota = Math.abs(Math.sin(ritmo));

  // ── cartel ──
  const saca = tramo(t, T.saca + 0.35, T.frente);
  const sube = rebote(t, T.frente + 0.1, T.arriba, 1.3);
  const oye = tramo(t, T.pinganillo + 0.15, T.oreja) * (1 - tramo(t, T.lanza - 0.3, T.lanza));
  const vuela = t >= T.lanza && t < T.caza;
  const sube2 = rebote(t, T.levanta, T.ocho - 0.05, 1.2);
  const recoge = tramo(t, T.finBaile, T.finBaile + 0.45);

  const pos = v(0, 1.0, -0.4);
  const rot: [number, number, number] = [0, 0, 0];
  let escala = 0;
  if (t > T.saca + 0.3 && t < T.lanza) {
    // sale por detrás, da la vuelta por su derecha y crece hasta el tamaño de verdad
    const a = -Math.PI / 2 - saca * Math.PI;
    pos.set(Math.cos(a) * 0.95 * Math.sin(saca * Math.PI) * 1.05, 1.0 + saca * 0.12, Math.sin(a) * 0.62);
    pos.lerp(v(0, 2.62, 0.12), sube);
    rot[1] = (1 - saca) * 1.7;
    rot[2] = Math.sin(saca * Math.PI) * 0.35;
    rot[0] = (1 - sube) * -0.12;
    escala = 0.12 + 0.88 * rebote(t, T.saca + 0.35, T.frente, 1.4);
    pos.x += oye * 0.34;
    pos.y -= oye * 0.05;
    rot[2] -= oye * 0.3 - Math.sin(t * 5) * 0.025 * oye;
    pos.y += Math.sin(t * 2.2) * 0.012 * sube;
    pos.y -= pulso(t, T.lanza - 0.3, 0.3) * 0.3; // coge impulso
  } else if (vuela) {
    const s = t - T.lanza;
    const total = T.caza - T.lanza;
    pos.set(0.34 * (1 - s / total), 2.55 + 9.6 * s - (9.6 / total) * s * s - (s / total) * 0.95, 0.12 + 0.38 * (s / total));
    rot[0] = (s / total) * Math.PI * 4;
    escala = 1;
  } else if (t >= T.caza) {
    const hunde = pulso(t, T.caza, 0.42);
    pos.set(0, 1.6 - hunde * 0.42, 0.5);
    pos.lerp(v(0, 2.62, 0.12), sube2);
    pos.x += Math.sin(ritmo) * 0.15 * baile;
    rot[2] = -Math.sin(ritmo) * 0.17 * baile;
    pos.y += bota * 0.05 * baile;
    // al terminar se lo queda bajo el brazo izquierdo
    pos.lerp(v(0.62, 0.98, 0.16), recoge);
    rot[1] = -0.62 * recoge;
    rot[2] += -0.12 * recoge;
    escala = 1 - 0.28 * recoge;
  }

  // ── manos: siguen al cartel cuando lo llevan ──
  const agarre = (lado: 1 | -1) =>
    v(lado * AGARRE.x * escala, AGARRE.y * escala, 0.03).applyEuler(new THREE.Euler(rot[0], rot[1], rot[2])).add(pos);
  const braceo = Math.sin(fase) * 0.42 * corre;
  const manoD = DESCANSO_D.clone().add(v(0.1 * corre, 0.28 * corre, braceo));
  const manoI = DESCANSO_I.clone().add(v(-0.1 * corre, 0.28 * corre, -braceo));
  manoD.lerp(v(-0.75, 1.35, 0.1), derrape);
  manoI.lerp(v(0.75, 1.35, 0.1), derrape);

  const llevaPito = tramo(t, T.quieto, T.pita - 0.05) * (1 - tramo(t, T.finPita, T.finPita + 0.35));
  const llevaPito2 = tramo(t, T.finBaile + 0.1, T.pita2 - 0.05) * (1 - tramo(t, T.senala - 0.25, T.senala));
  manoD.lerp(BOCA, Math.max(llevaPito, llevaPito2));

  const busca = tramo(t, T.saca, T.saca + 0.35) * (1 - tramo(t, T.saca + 0.45, T.frente - 0.2));
  const agarra = tramo(t, T.saca + 0.45, T.frente - 0.1);
  if (t < T.lanza) {
    manoD.lerp(v(-0.34, 1.0, -0.22), busca).lerp(agarre(-1), agarra);
    manoI.lerp(v(0.34, 1.0, -0.22), busca).lerp(agarre(1), agarra);
    // aguanta el cartel con la izquierda, por el centro, y se toca la oreja derecha
    const centro = v(0, AGARRE.y * escala, 0.03).applyEuler(new THREE.Euler(...rot)).add(pos);
    manoI.lerp(centro, oye);
    manoD.lerp(v(-0.3, 1.84 + Math.sin(t * 9) * 0.008, 0.06), oye);
  } else if (t < T.caza) {
    // el gesto del VAR: las dos manos dibujan una pantalla
    const d = c01((t - T.dibuja) / (T.entra - 0.1 - T.dibuja));
    const w = 0.5;
    const [arriba, abajo] = [1.98, 1.3];
    const px = d < 0.34 ? w * (d / 0.34) : d < 0.67 ? w : w * (1 - (d - 0.67) / 0.33);
    const py = d < 0.34 ? arriba : d < 0.67 ? arriba - (arriba - abajo) * ((d - 0.34) / 0.33) : abajo;
    const e = tramo(t, T.lanza + 0.1, T.dibuja);
    const alza = v(0.3, 2.35, 0.2);
    const vuelve = tramo(t, T.var, T.caza);
    const caza = v(AGARRE.x, 1.24, 0.53);
    manoD.copy(v(-alza.x, alza.y, alza.z)).lerp(v(-px, py, 0.55), e).lerp(v(-caza.x, caza.y, caza.z), vuelve);
    manoI.copy(alza).lerp(v(px, py, 0.55), e).lerp(caza, vuelve);
  } else {
    manoI.copy(agarre(1));
    manoD.lerp(agarre(-1), 1 - tramo(t, T.finBaile, T.finBaile + 0.3));
    const s = rebote(t, T.senala - 0.25, T.senala + 0.15, 2.2);
    manoD.lerp(v(-0.2, 0.92, 0.78), s);
  }

  const susto = tramo(t, T.pinganillo, T.pinganillo + 0.12) * (1 - tramo(t, T.oreja + 0.7, T.oreja + 1.1));
  const mira = tramo(t, T.lanza, T.lanza + 0.15) * (1 - tramo(t, T.dibuja - 0.1, T.dibuja + 0.1)) + tramo(t, T.var, T.var + 0.2) * (1 - tramo(t, T.caza, T.caza + 0.2));
  const asiente = oye * Math.sin(t * 7.5) * 0.07 * tramo(t, T.oreja + 0.5, T.oreja + 0.7);
  const sopla = Math.max(tramo(t, T.pita - 0.12, T.pita) * (1 - tramo(t, T.finPita - 0.1, T.finPita)), tramo(t, T.pita2 - 0.12, T.pita2) * (1 - tramo(t, T.pita2 + 0.5, T.pita2 + 0.6)));
  const orgullo = tramo(t, T.arriba, T.siete) * (1 - tramo(t, T.pinganillo, T.pinganillo + 0.15));
  const alegre = Math.max(orgullo, tramo(t, T.ocho, T.ocho + 0.2));

  return {
    x,
    salto: Math.abs(Math.cos(fase)) * 0.09 * corre + bota * 0.2 * baile,
    agacha: derrape * 0.13 + pulso(t, T.lanza - 0.32, 0.4) * 0.14 + pulso(t, T.caza, 0.46) * 0.24 + (1 - bota) * 0.07 * baile + pulso(t, T.saca, 0.9) * 0.04,
    giro: (Math.PI / 2) * 0.86 * (1 - tramo(t, T.frena, T.quieto)) + Math.sin(ritmo / 2) * 0.16 * baile,
    inclina: corre * 0.2 - derrape * 0.3 - pulso(t, T.saca + 0.2, 1) * 0.1 + sopla * 0.09 + tramo(t, T.senala - 0.2, T.senala + 0.1) * 0.16,
    ladea: -oye * 0.05 + Math.sin(ritmo) * 0.09 * baile,
    marcha: corre,
    fase,
    manoD,
    manoI,
    cabeza: [
      asiente - mira * 0.55 - sopla * 0.06 + tramo(t, T.senala - 0.2, T.senala + 0.1) * 0.24 - orgullo * 0.08,
      oye * 0.16 + (t < T.quieto ? -0.35 * tramo(t, 2.4, 3) * (1 - tramo(t, 3.5, 4)) : 0),
      oye * 0.17 + Math.sin(ritmo) * -0.1 * baile,
    ],
    cejas: susto + mira * 0.6 + alegre * 0.5 - sopla * 0.4,
    ojos: 1 + susto * 0.45 - sopla * 0.55,
    boca: Math.max(alegre, 0) - susto * 1,
    mofletes: sopla,
    silbato: Math.max(llevaPito, llevaPito2),
    cartel: { pos, rot, escala },
    recuadro: t >= T.dibuja && t <= T.var ? c01((t - T.dibuja) / (T.entra - 0.1 - T.dibuja)) : 0,
  };
}

/** Cámara: posición y punto al que mira. `d` es la distancia a la que el cartel cabe en la pantalla. */
export function camara(t: number, d: number, pos: V, mira: V) {
  const claves: [number, V, V][] = [
    [0, v(1.4, 0.35, d + 2.2), v(-1, 1.9, 0)],
    [T.corre + 0.3, v(0.2, 0.45, d + 1.2), v(-3.1, 1.5, 0)],
    [T.corre + 1.2, v(-0.6, 0.6, d + 0.4), v(-2.3, 1.3, 0)],
    [T.frena + 0.1, v(0, 0.95, d * 0.95), v(-0.35, 1.35, 0)],
    [T.quieto, v(0.25, 1.35, d * 0.86), v(0, 1.42, 0)],
    [T.finPita, v(0, 1.5, d * 0.72), v(0, 1.48, 0)],
    [T.arriba, v(0, 1.3, d), v(0, 1.72, 0)],
    [T.pinganillo, v(0.12, 1.25, d * 0.96), v(0, 1.74, 0)],
    [T.oreja + 0.3, v(-0.1, 1.75, d * 0.9), v(0.2, 1.93, 0)],
    [T.lanza - 0.1, v(-0.05, 1.72, d * 0.86), v(0.19, 1.95, 0)],
    [T.dibuja + 0.2, v(0, 1.68, d * 0.82), v(0, 1.66, 0)],
    [T.entra, v(0, 1.64, d * 0.76), v(0, 1.64, 0)],
    [T.var, v(0, 1.64, 1.15), v(0, 1.64, 0)],
    [T.var + 0.02, v(0, 1.5, d * 0.95), v(0, 1.9, 0)],
    [T.ocho, v(0, 1.25, d), v(0, 1.72, 0)],
    [T.finBaile, v(0.3, 1.3, d * 1.04), v(0, 1.68, 0)],
    [T.senala, v(0, 1.62, d * 0.72), v(0, 1.45, 0)],
    [T.senala + 0.35, v(0, 1.66, d * 0.72), v(0, 1.36, 0)],
    [T.fin, v(0, 1.9, d * 0.62), v(0, -4.5, 1.4)],
  ];
  let i = 0;
  while (i < claves.length - 2 && t >= claves[i + 1][0]) i++;
  const [ta, pa, ma] = claves[i];
  const [tb, pb, mb] = claves[i + 1];
  const k = tramo(t, ta, tb);
  pos.lerpVectors(pa, pb, k);
  mira.lerpVectors(ma, mb, k);
  // cámara al hombro, y sacudida cuando frena y cuando caza el cartel
  const s = 0.012 + (pulso(t, T.frena + 0.1, 0.4) + pulso(t, T.caza, 0.35)) * 0.05;
  pos.x += Math.sin(t * 1.7) * s + Math.sin(t * 31) * (s - 0.012) * 0.5;
  pos.y += Math.cos(t * 1.3) * s + Math.cos(t * 37) * (s - 0.012) * 0.5;
}
