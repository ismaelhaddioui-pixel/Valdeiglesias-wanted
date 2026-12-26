// Mapa de game.js: quién llama a quién, en qué bloque está cada cosa y qué funciones pisan otros bloques.
// Sirve para no leer las 14.000 líneas (ni gastar tokens): pregunta por un nombre y abre solo ese trozo.
// Se calcula al momento desde el código, así que nunca se queda viejo y no hay nada que subir al repo.
// Uso:
//   npm run -s mapa -- bloques            lista de bloques con sus líneas
//   npm run -s mapa -- quien openDlg      dónde está, quién la pisa, quién la usa y qué usa ella
//   npm run -s mapa -- ver openDlg        su código
//   npm run -s mapa -- busca gasolina     nombres y comentarios que contienen el texto
//   npm run -s mapa -- pisadas            funciones que otros bloques amplían (cuidado al tocarlas)
//   npm run -s mapa -- libre              siguiente número de bloque y de interior sin usar
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Linter } from 'eslint';

const [orden = 'ayuda', ...resto] = process.argv.slice(2), arg = resto.join(' ');
const codigo = readFileSync(fileURLToPath(new URL('../game.js', import.meta.url)), 'utf8');
const lineas = codigo.split('\n');
const corta = (t, n = 130) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

// ---------- bloques: por su comentario «BLOQUE N ·» ----------
const bloques = [{ n: 'base', ini: 1, titulo: 'escena, mundo, coches, gente, jugador, interiores y tiendas' }];
lineas.forEach((l, i) => { const m = /^\/\/\s+BLOQUE (\d+) · (.*)/.exec(l); if (m) bloques.push({ n: m[1], ini: i + 1, titulo: m[2].trim() }); });
bloques.forEach((b, i) => { b.fin = (bloques[i + 1]?.ini ?? lineas.length + 1) - 1; });
const bloqueDe = (linea) => bloques.findLast((b) => b.ini <= linea).n;

// ---------- nombres globales del juego y sus usos (con los ámbitos de verdad, no buscando texto) ----------
function analizar() {
  const nombres = new Map(), usos = [];
  const regla = { create: (ctx) => ({ 'Program:exit'(raiz) {
    const sc = ctx.sourceCode, caja = raiz.body.find((n) => n.type === 'BlockStatement');
    const ambito = caja && sc.scopeManager.acquire(caja);
    if (!ambito) throw new Error('game.js ya no está dentro de un bloque { }: hay que ajustar scripts/mapa.mjs');
    for (const v of ambito.variables) {
      const d = v.defs[0]; if (!d) continue;
      const nodo = d.type === 'Variable' ? (d.parent.declarations.length === 1 ? d.parent : d.node) : d.node;
      const valor = d.node.init?.type ?? d.node.type;
      nombres.set(v.name, { nombre: v.name, ini: nodo.loc.start.line, fin: nodo.loc.end.line, r: nodo.range, tipo: /Function/.test(valor) ? 'función' : /Class/.test(valor) ? 'clase' : 'dato' });
    }
    for (const v of ambito.variables) for (const ref of v.references) {
      if (ref.init) continue;
      const p = ref.identifier.parent;
      const pisa = ref.isWrite() && p.type === 'AssignmentExpression' && p.left === ref.identifier && /Function/.test(p.right.type);
      usos.push({ a: v.name, linea: ref.identifier.loc.start.line, pos: ref.identifier.range[0], pisa });
    }
  } }) };
  const avisos = new Linter().verify(codigo, [{ files: ['**/*.js'], languageOptions: { ecmaVersion: 2025, sourceType: 'script' }, plugins: { m: { rules: { mapa: regla } } }, rules: { 'm/mapa': 'error' } }], { filename: 'game.js', allowInlineConfig: false });
  if (avisos.length) throw new Error(`game.js:${avisos[0].line} ${avisos[0].message}`);
  // cada uso, dentro de qué nombre global está (el más ajustado)
  const lista = [...nombres.values()].sort((a, b) => a.r[0] - b.r[0]);
  for (const u of usos) {
    let lo = 0, hi = lista.length - 1, d = null;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (lista[m].r[0] <= u.pos) { d = lista[m]; lo = m + 1; } else hi = m - 1; }
    u.de = d && d.r[1] >= u.pos ? d.nombre : `(suelto, bloque ${bloqueDe(u.linea)})`;
  }
  return { nombres, usos };
}
const unicos = (us, k) => [...new Map(us.map((u) => [u[k], u])).values()];
const donde = (s) => `game.js:${s.ini}${s.fin > s.ini ? '-' + s.fin : ''} · bloque ${bloqueDe(s.ini)}`;
function pide(nombres) {
  const s = nombres.get(arg); if (s) return s;
  const cerca = [...nombres.keys()].filter((n) => arg && n.toLowerCase().includes(arg.toLowerCase())).slice(0, 12);
  console.error(`No hay ningún nombre global «${arg}».${cerca.length ? ' ¿Quizá ' + cerca.join(', ') + '?' : ''}`); process.exit(1);
}

if (orden === 'bloques') {
  for (const b of bloques) console.log(`${b.n.padStart(4)}  ${String(b.ini).padStart(5)}-${String(b.fin).padEnd(5)}  ${corta(b.titulo, 100)}`);
} else if (orden === 'quien') {
  const { nombres, usos } = analizar(), s = pide(nombres);
  const entran = usos.filter((u) => u.a === s.nombre), pisan = entran.filter((u) => u.pisa), usan = unicos(entran.filter((u) => u.de !== s.nombre), 'de'), usa = unicos(usos.filter((u) => u.de === s.nombre && u.a !== s.nombre), 'a');
  console.log(`${s.nombre} (${s.tipo}) · ${donde(s)}\n  ${corta(lineas[s.ini - 1].trim(), 160)}`);
  if (pisan.length) console.log(`\nLa amplían después (${pisan.length}; cada una suele llamar a la anterior: mira todas):\n${pisan.map((u) => `  game.js:${u.linea} · bloque ${bloqueDe(u.linea)} · en ${u.de}`).join('\n')}`);
  console.log(`\nLa usan (${usan.length}): ${usan.slice(0, 40).map((u) => `${u.de}:${u.linea}`).join(', ')}${usan.length > 40 ? ` … y ${usan.length - 40} más` : ''}`);
  console.log(`\nUsa (${usa.length}): ${usa.slice(0, 40).map((u) => u.a).join(', ')}${usa.length > 40 ? ` … y ${usa.length - 40} más` : ''}`);
} else if (orden === 'ver') {
  const s = pide(analizar().nombres);
  console.log(`// ${donde(s)}\n${lineas.slice(s.ini - 1, s.fin).join('\n')}`);
} else if (orden === 'busca' && arg) {
  const q = arg.toLowerCase(), hay = [...analizar().nombres.values()].filter((s) => s.nombre.toLowerCase().includes(q));
  for (const s of hay.slice(0, 40)) console.log(`${s.nombre} (${s.tipo}) · ${donde(s)}`);
  const com = lineas.flatMap((l, i) => { const m = /(?:^|\s)\/\/ ?(.*)$/.exec(l); return m && m[1].toLowerCase().includes(q) ? [`game.js:${i + 1} // ${corta(m[1])}`] : []; });
  console.log(com.slice(0, 25).join('\n'));
  if (hay.length > 40 || com.length > 25) console.log(`… hay más (${hay.length} nombres y ${com.length} comentarios): afina la búsqueda`);
} else if (orden === 'pisadas') {
  const cuenta = new Map(); for (const u of analizar().usos) if (u.pisa) cuenta.set(u.a, [...(cuenta.get(u.a) ?? []), bloqueDe(u.linea)]);
  for (const [n, b] of [...cuenta].sort((x, y) => y[1].length - x[1].length)) console.log(`${String(b.length).padStart(3)}  ${n}  ← bloques ${b.join(', ')}`);
} else if (orden === 'libre') {
  const salas = [...codigo.matchAll(/roomShell\('[^']+',\s*(\d+)/g)].map((m) => +m[1]);
  console.log(`Siguiente bloque: ${Math.max(...bloques.slice(1).map((b) => +b.n)) + 1}\nSiguiente interior (roomShell): ${Math.max(...salas) + 1}\nSi alguien tiene un PR abierto con ese número, coge el siguiente.`);
} else {
  console.log('Órdenes: bloques · quien <nombre> · ver <nombre> · busca <texto> · pisadas · libre'); if (orden !== 'ayuda') process.exit(1);
}
