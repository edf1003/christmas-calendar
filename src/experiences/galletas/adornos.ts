/** Cada adorno tiene tres opciones; la galleta guarda el índice elegido (-1 = sin poner). */
export const adornos = [
  { nombre: 'Ojos', icono: '👀', opciones: ['Puntitos', 'Felices', 'Guiño'] },
  { nombre: 'Boca', icono: '👄', opciones: ['Sonrisa', 'Risa', 'Besito'] },
  { nombre: 'Gorro', icono: '🎅', opciones: ['Papá Noel', 'De lana', 'Lazo'] },
  { nombre: 'Bufanda', icono: '🧣', opciones: ['Roja', 'Verde', 'Rayas'] },
  { nombre: 'Botones', icono: '🍬', opciones: ['Gominolas', 'Corazones', 'Glaseado'] },
];

export type Galleta = number[];
export const vacia = (): Galleta => adornos.map(() => -1);
export const completa = (g: Galleta) => g.every((v) => v >= 0);

/** Silueta del muñeco, en coordenadas de dibujo (200 × 260). La usan el dibujo y el modelo 3D. */
export const cuerpo =
  'M100 22 C128 22 146 42 146 66 C146 82 138 94 128 101 C142 108 162 106 176 112 C194 120 188 148 168 146 C156 145 144 142 136 142 C134 160 138 172 148 190 C160 212 162 232 142 240 C122 248 110 228 100 206 C90 228 78 248 58 240 C38 232 40 212 52 190 C62 172 66 160 64 142 C56 142 44 145 32 146 C12 148 6 120 24 112 C38 106 58 108 72 101 C62 94 54 82 54 66 C54 42 72 22 100 22Z';
