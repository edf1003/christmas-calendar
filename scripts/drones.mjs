// Convierte el ramo de lirios (public/ramo/lily_bouquet.html) en posiciones para el espectáculo de drones del 1 de enero.
// Usa la geometría del propio HTML: si cambias el ramo, vuelve a ejecutarlo con `node scripts/drones.mjs`.
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/ramo/lily_bouquet.html', import.meta.url), 'utf8');
// menos flores y más grandes que en letras: cada dron es un punto, y así cada lirio se reconoce
const js = html
  .slice(html.indexOf('const SEED'), html.indexOf('const canvas = document'))
  .replace(/SIDE_FLOWERS = \d+/, 'SIDE_FLOWERS = 0')
  .replace(/STEMS = \d+/, 'STEMS = 13')
  .replace(/HALF_OPEN_SHARE = [\d.]+/, 'HALF_OPEN_SHARE = 0.12')
  .replace(/FLOWER_SIZE = [\d.]+/, 'FLOWER_SIZE = 0.235');
const { stems, bez, bezD, leafShape, petalShape, petalState, petalPoint, build, KIND } = new Function(
  `${js.slice(0, js.lastIndexOf('/*'))}; return { stems, bez, bezD, leafShape, petalShape, petalState, petalPoint, build, KIND };`,
)();

const PASO = 0.0205; // separación entre drones, en unidades del ramo (alto ≈ 1)
const partes = build(PASO);
partes.flowers.forEach((f) => Object.assign(f, { start: 0, delay: 0 }));
// capullo, a medio abrir y abierta
const estados = [0.7, 2.0, Infinity].map((t) => petalState(partes, t, 0));
const puntos = []; // [x,y,z]×3, color, orden (0–1), flor (0–1)
const p3 = [0, 0, 0];
const fijo = (x, y, z, color, orden) => puntos.push([x, y, z, x, y, z, x, y, z, color, orden, 0]);

stems.forEach((st) => {
  const n = Math.round(st.len / PASO);
  for (let i = 0; i <= n; i++) {
    const [x, y] = bez(st, i / n);
    fijo(x, y, st.kz * x, 1 + (i % 2), (i / n) * 0.8);
  }
});
// hojas: solo el contorno, sacado de las partículas del borde
for (let i = 0; i < partes.n; i++) {
  if (partes.K[i] !== KIND.LEAF || Math.abs(partes.V[i]) < 0.99) continue;
  const x = partes.X[i];
  fijo(x, partes.Y[i], stems[partes.S[i]].kz * x, partes.V[i] > 0 ? 3 : 2, partes.T[i] * 0.8);
}
// lazo
for (let j = -1; j <= 1; j++) for (let k = 0; k < 16; k++) {
  const a = (k / 16) * Math.PI * 2;
  fijo(Math.cos(a) * 0.052, -0.115 + j * 0.017, Math.sin(a) * 0.052, 0, 0.1);
}
partes.petals.forEach((p, pi) => {
  const f = partes.flowers[p.f];
  const orden = 0.8 + 0.2 * ((p.f * 0.618) % 1);
  const pon = (u, v, color) => {
    const fila = [];
    for (const e of estados) {
      petalPoint(partes, e, pi, u, v, p3);
      fila.push(...p3);
    }
    puntos.push([...fila, color, orden, (p.f * 0.382) % 1]);
  };
  if (p.kind === KIND.STAMEN) return pon(1, 0, 4);
  // colores 5…: tres tonos (base, medio, punta) por paleta
  const tono = (u) => 5 + f.pal * 3 + (u < 0.35 ? 0 : u < 0.75 ? 1 : 2);
  const m = Math.max(3, Math.round(p.L / PASO));
  for (let i = 1; i < m; i++) for (const v of [-1, 1]) pon(i / m, v, tono(i / m));
  pon(1, 0, tono(1));
  // nervio central
  for (let i = 1; i < m; i += 2) pon(i / m, 0, 5 + f.pal * 3 + 1);
});

const N = puntos.length;
const datos = new Int16Array(N * 12);
puntos.forEach((p, i) => p.forEach((v, j) => (datos[i * 12 + j] = j === 9 ? v : Math.round(v * 10000))));
const b64 = Buffer.from(datos.buffer).toString('base64');
writeFileSync(
  new URL('../src/experiences/prorroga/amanecer/ramo.ts', import.meta.url),
  `// Generado por scripts/drones.mjs a partir de public/ramo/lily_bouquet.html. No editar a mano.\nexport const N = ${N};\nexport const datos = '${b64}';\n`,
);
const r = (j, f) => f(...puntos.map((p) => p[j]));
console.log(N, 'drones', 'x', r(6, Math.min), r(6, Math.max), 'y', r(7, Math.min), r(7, Math.max), Math.round(b64.length / 1024), 'KB');
