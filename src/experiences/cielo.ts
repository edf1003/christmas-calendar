/** Pseudoaleatorio estable: la escena sale siempre igual. */
export const azar = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
