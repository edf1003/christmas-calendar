/** PRNG determinista (mulberry32): misma semilla, misma secuencia. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semilla estable para un día de diciembre. */
export function daySeed(day: number, year = 2026) {
  return year * 10_000 + 1200 + day;
}

export type FlowerGenes = {
  hue: number;
  petals: number;
  layers: number;
  petalLength: number;
  petalWidth: number;
  twist: number;
};

/** Rasgos de la flor de un día. Las experiencias del hito 2 parten de aquí. */
export function flowerGenes(day: number): FlowerGenes {
  const r = rng(daySeed(day));
  return {
    hue: Math.floor(r() * 360),
    petals: 5 + Math.floor(r() * 5),
    layers: 1 + Math.floor(r() * 2),
    petalLength: 0.62 + r() * 0.25,
    petalWidth: 0.22 + r() * 0.16,
    twist: r() * 40,
  };
}
