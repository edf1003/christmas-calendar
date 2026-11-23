// Lista lo que falta por preparar:
//  - textos marcados con [[ESCRIBIR: ...]] en src/
//  - fotos y audios (/media/...) que se usan pero no están en public/media/
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const src = join(root, 'src');
const marker = /\[\[ESCRIBIR:([^\]]*)\]\]/g;
const media = /['"](\/media\/[^'"]+)['"]/g;

let textos = 0;
const usados = new Map();

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(name)) {
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          const where = `${relative(root, path)}:${i + 1}`;
          if (line.trim().startsWith('//')) return;
          for (const m of line.matchAll(marker)) {
            textos++;
            console.log(`${where}  ${m[1].trim()}`);
          }
          for (const m of line.matchAll(media)) if (!usados.has(m[1])) usados.set(m[1], where);
        });
    }
  }
}

console.log('TEXTOS POR ESCRIBIR\n');
walk(src);

const faltan = [...usados].filter(([p]) => !existsSync(join(root, 'public', p)));
console.log('\nFOTOS Y AUDIOS QUE FALTAN EN public/media/\n');
for (const [p, where] of faltan) console.log(`${p}  (usado en ${where})`);

console.log(`\n${textos} textos y ${faltan.length} archivos pendientes`);
