// Monta «web-next/»: Valdeiglesias Next listo para colgar en cualquier alojamiento de archivos y jugar desde un enlace.
//   node scripts/next-navegador.mjs            copia para probar
//   node scripts/next-navegador.mjs --paquete  la que se cuelga: todo el código de next/ en un archivo
// Es el mismo juego, con index.html ya montado (sin el paso de next.html) y sin lo que solo sirve en la web oficial.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const raiz = resolve(import.meta.dirname, '..'), sal = resolve(raiz, 'web-next');
rmSync(sal, { recursive: true, force: true }); mkdirSync(sal);
for (const p of ['game.js', 'next', 'errores.js', 'historia', 'data.json', 'tema.css', 'lib', 'music', 'sfx', 'voz', 'icons', 'arboles', 'assets', 'coches', 'fuentes', 'gente', 'tex', 'CREDITOS.md']) cpSync(resolve(raiz, p), resolve(sal, p), { recursive: true });

let html = readFileSync(resolve(raiz, 'index.html'), 'utf8');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Valdeiglesias Next</title>')
  .replace(/^<meta (property="og:|name="twitter:).*\n/gm, '')
  .replace(/<link rel="preload" href="assets\/title[^>]*>/, '<link rel="preload" href="next/portada.webp" as="image" fetchpriority="high">').replace('</head>', '<link rel="stylesheet" href="next/interfaz.css">\n</head>'); // la tarjeta al compartir es de la web oficial
html = html.replace('<script src="game.js"', '<script src="next/comarca-previa.js"></script>\n<script src="game.js"');
const fin = html.lastIndexOf('</body>'); if (fin < 0) throw new Error('index.html no tiene </body>');
writeFileSync(resolve(sal, 'index.html'), html.slice(0, fin) + '<script type="module" src="next/main.js"></script>\n' + html.slice(fin));
if (process.argv.includes('--paquete')) {
  const uno = resolve(sal, 'uno.js'); execFileSync(resolve(raiz, 'node_modules/.bin/rolldown'), [resolve(sal, 'next/main.js'), '--format', 'esm', '--file', uno], { stdio: 'ignore' });
  for (const f of readdirSync(resolve(sal, 'next'))) if (f.endsWith('.js') && !['comarca-previa.js', 'via.js'].includes(f)) rmSync(resolve(sal, 'next', f)); renameSync(uno, resolve(sal, 'next/main.js'));
  for (const f of ['LEEME.md', 'LISTA.md']) rmSync(resolve(sal, 'historia', f), { force: true });
}
// instalable: su propio manifiesto y su propio service worker, con la huella de lo que se guarda para siempre
rmSync(resolve(sal, 'next/app'), { recursive: true }); cpSync(resolve(raiz, 'next/app/manifest.webmanifest'), resolve(sal, 'manifest.webmanifest'));
const h = createHash('sha256'), mira = (d) => { for (const f of readdirSync(d).sort()) { const r = join(d, f), s = statSync(r); if (s.isDirectory()) { if (f !== 'music') mira(r); } else if (!/\.(js|css|json|yaml|html|md|webmanifest)$/.test(f) || d.endsWith('lib')) h.update(relative(sal, r) + s.size).update(readFileSync(r)); } }; mira(sal);
writeFileSync(resolve(sal, 'sw.js'), readFileSync(resolve(raiz, 'next/app/sw.js'), 'utf8').replaceAll('__VERSION__', h.digest('hex').slice(0, 10)));
console.log('Listo: ' + sal);
