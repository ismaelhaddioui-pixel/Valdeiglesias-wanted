// Monta «web-next/»: Valdeiglesias Next listo para colgar en cualquier alojamiento de archivos y jugar desde un enlace.
//   node scripts/next-navegador.mjs
// Es el mismo juego, con index.html ya montado (sin el paso de next.html) y sin lo que solo sirve en la web oficial.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..'), sal = resolve(raiz, 'web-next');
rmSync(sal, { recursive: true, force: true }); mkdirSync(sal);
for (const p of ['game.js', 'next', 'errores.js', 'historia', 'data.json', 'tema.css', 'lib', 'music', 'sfx', 'voz', 'icons', 'arboles', 'assets', 'coches', 'fuentes', 'gente', 'tex', 'CREDITOS.md']) cpSync(resolve(raiz, p), resolve(sal, p), { recursive: true });

let html = readFileSync(resolve(raiz, 'index.html'), 'utf8');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Valdeiglesias Next</title>')
  .replace(/^<(meta (property="og:|name="twitter:)|link rel="manifest").*\n/gm, '')
  .replace(/<link rel="preload" href="assets\/title[^>]*>/, '<link rel="preload" href="next/portada.webp" as="image" fetchpriority="high">').replace('</head>', '<link rel="stylesheet" href="next/interfaz.css">\n</head>'); // la tarjeta al compartir es de la web oficial
html = html.replace('<script src="game.js"', '<script src="next/comarca-previa.js"></script>\n<script src="game.js"');
const fin = html.lastIndexOf('</body>'); if (fin < 0) throw new Error('index.html no tiene </body>');
writeFileSync(resolve(sal, 'index.html'), html.slice(0, fin) + '<script type="module" src="next/main.js"></script>\n' + html.slice(fin));
console.log('Listo: ' + sal);
