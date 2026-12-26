import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const out = resolve(root, 'dist');
mkdirSync(out, { recursive: true });

for (const path of ['game.js', 'next.html', 'next', 'errores.js', 'errores.html', 'historia', 'data.json', 'sw.js', 'manifest.webmanifest', 'og.jpg', 'tema.css', 'lib', 'music', 'sfx', 'voz', 'icons', 'arboles', 'assets', 'coches', 'fuentes', 'gente', 'tex']) {
  const source = resolve(root, path);
  if (!existsSync(source)) throw new Error(`Falta un recurso de runtime necesario: ${path}`);
  cpSync(source, resolve(out, path), { recursive: true, force: true });
}
