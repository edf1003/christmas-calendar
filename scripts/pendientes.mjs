// Lista los textos pendientes marcados con [[ESCRIBIR: ...]] en src/.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const marker = /\[\[ESCRIBIR:([^\]]*)\]\]/g;
let total = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(name)) {
      readFileSync(path, 'utf8').split('\n').forEach((line, i) => {
        for (const m of line.matchAll(marker)) {
          total++;
          console.log(`${relative(process.cwd(), path)}:${i + 1}  ${m[1].trim()}`);
        }
      });
    }
  }
}

walk(root);
console.log(`\n${total} pendientes`);
