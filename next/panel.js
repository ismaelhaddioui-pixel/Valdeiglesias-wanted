// Panel de ajustes de Next (tecla O o botón NEXT) y comparación con el juego de siempre (tecla T).
export const NIVELES = {
  minimo: { directo: true, ligero: true, msaa: 0, oclusion: false, reflejos: false, pasos: 0, luces: false, rayos: false, bruma: false, movimiento: false, brillo: false, exposicion: false, cine: false },
  bajo: { directo: false, ligero: true, msaa: 2, oclusion: false, reflejos: true, pasos: 20, luces: true, rayos: false, bruma: true, movimiento: false, brillo: true, exposicion: true, cine: true },
  medio: { directo: false, ligero: false, msaa: 2, oclusion: true, reflejos: true, pasos: 28, luces: true, rayos: true, bruma: true, movimiento: true, brillo: true, exposicion: true, cine: true },
  alto: { directo: false, ligero: false, msaa: 4, oclusion: true, reflejos: true, pasos: 44, luces: true, rayos: true, bruma: true, movimiento: true, brillo: true, exposicion: true, cine: true },
  ultra: { directo: false, ligero: false, ultra: true, msaa: 2, oclusion: true, reflejos: true, pasos: 48, luces: true, rayos: true, bruma: true, movimiento: true, brillo: true, exposicion: true, cine: true }, // solo ordenador
};
const FISICA = { sonido: true, musica: true, radio: true, flota: true, charla: true, escenas: true, pueblo: true, cielo: true, hierba: true, calle: true, vecinos: true, heroe: true, peso: true, abolladuras: true, cuerpos: true, camara: true };
const NOMBRES = [
  ['Pueblo'], ['pueblo', 'Suelos, fachadas y tejados reales'], ['cielo', 'Nubes y horizonte real de la sierra'], ['hierba', 'Hierba en 3D (calidad media o alta)'], ['calle', 'Coches, contenedores y sombras de contacto'], ['vecinos', 'Vecinos nuevos'], ['heroe', 'Protagonista nuevo (no enseña la ropa comprada)'],
  ['Imagen'], ['reflejos', 'Calle mojada con reflejos'], ['luces', 'Farolas, faros y sirenas que alumbran'], ['oclusion', 'Sombras de contacto'], ['rayos', 'Rayos de sol'], ['bruma', 'Bruma'], ['movimiento', 'Desenfoque al correr'], ['brillo', 'Brillo de las luces'], ['exposicion', 'El ojo se acostumbra a la luz'], ['cine', 'Color de cine'],
  ['Coches'], ['flota', 'Coches nuevos: ruedas, interior y puertas'], ['charla', 'Cámara y gestos al hablar'], ['escenas', 'Escenas al descubrir sitios'],
  ['Sonido'], ['sonido', 'Ambiente del pueblo y motores'], ['musica', 'Música al pasear'], ['radio', 'Radio al subir al coche'],
  ['Física'], ['peso', 'Conducción de Next'], ['abolladuras', 'Chapa que se abolla'], ['cuerpos', 'Caídas con peso'], ['camara', 'Cámara que acompaña'],
];
const ESCENAS = [['Noche de lluvia', .93, 'lluvia'], ['Atardecer', .735, 'sol'], ['Mediodía', .5, 'sol'], ['Niebla al alba', .27, 'niebla']];
const CLAVE = 'vw_next3'; // el 3: la calidad guardada antes de elegirla según la gráfica no vale

export function opciones(tactil, equipo) {
  let g = {}; try { g = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch { /* sin guardado: se usan los de fábrica */ }
  if (!tactil && equipo === 'ultra' && !g.conUltra) delete g.nivel; g.conUltra = true; // quien ya jugaba con una buena gráfica estrena Ultra una vez; después manda lo que elija
  let pide = new URLSearchParams(location.search).get('calidad'); if (tactil && pide === 'ultra') pide = 'alto'; if (tactil && g.nivel === 'ultra') g.nivel = 'alto'; const nivel = NIVELES[pide] ? pide : NIVELES[g.nivel] ? g.nivel : equipo;
  return { nivel, ...NIVELES[nivel], ...FISICA, conUltra: true, mojado: 1, ...(pide ? {} : g), directo: NIVELES[nivel].directo, ultra: !!NIVELES[nivel].ultra, ligero: NIVELES[nivel].ligero, msaa: NIVELES[nivel].msaa, corte: 0, vista: 1, recorta: tactil && equipo !== 'medio' && !/^(medio|alto)$/.test(pide) }; // recorta: modelos y texturas pequeños
}
export function creaPanel(g, op, avisa) {
  const guarda = () => { try { const { corte: _, vista: _v, recorta: _r, ...x } = op; localStorage.setItem(CLAVE, JSON.stringify(x)); } catch { /* modo privado */ } };
  const css = document.createElement('style'); css.textContent = `
#nx{position:fixed;inset:0;z-index:8;display:none;justify-content:flex-end;background:#0005}#nx.on{display:flex}
#nx .p{width:min(400px,100vw);height:100%;overflow:auto;background:#0e1015f5;border-left:3px solid #ffd23f;padding:max(16px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) 18px;box-sizing:border-box;text-shadow:none}
#nx h2{margin:0;font-size:28px;font-weight:800;color:#ffd23f}#nx h3{margin:18px 0 4px;font-size:16px;font-weight:700;color:#c9cdd6}
#nx label{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;border-top:1px solid #ffffff1f;font-size:18px;cursor:pointer}
#nx input[type=checkbox]{width:24px;height:24px;accent-color:#ffd23f;flex:none}#nx input[type=range]{width:100%;height:44px;accent-color:#ffd23f}
#nx .f{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}#nx .f.t{grid-template-columns:repeat(4,1fr)}
#nx button{min-height:44px;border-radius:8px;border:2px solid #ffffff3d;background:#1d2029;color:#fff;font:700 17px "Barlow Condensed",sans-serif;cursor:pointer}#nx button.on{background:#ffd23f;border-color:#ffd23f;color:#000}
#nx button:focus-visible,#nx input:focus-visible,#nxB:focus-visible{outline:3px solid #5ec8ff;outline-offset:2px}#nx .c{position:sticky;bottom:0;width:100%;margin-top:16px;background:#ffd23f;color:#000;border-color:#ffd23f}
#nxT{color:#ffd23f;font-weight:700;font-size:19px;margin:6px 0 0}`; document.head.append(css);
  const el = document.createElement('div'); el.id = 'nx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Ajustes de Next');
  el.innerHTML = `<div class="p"><h2>Next</h2><h3>Momento del día</h3><div class="f">${ESCENAS.map(([n], i) => `<button data-e="${i}">${n}</button>`).join('')}</div>
<h3>Calidad</h3><div class="f t">${Object.keys(NIVELES).filter((n) => n !== 'ultra' || !document.body.classList.contains('touch')).map((n) => `<button data-n="${n}">${{ minimo: 'Mínima', bajo: 'Baja', medio: 'Media', alto: 'Alta', ultra: 'Ultra' }[n]}</button>`).join('')}</div>
<h3><label for="nxC" style="border:0;min-height:0;font-size:16px">Comparar: juego de siempre / Next</label></h3><input type="range" id="nxC" min="0" max="100" value="0">
<h3>Ir directamente a</h3><div class="f"><button data-g="saba">Probar el deportivo</button><button data-g="taller">Taller y tuneo</button><button data-g="gym">Gimnasio</button><button data-g="carrera">Carreras ilegales</button></div>
<label>Calle siempre mojada<input type="checkbox" data-m></label>
${NOMBRES.map(([k, n]) => n ? `<label>${n}<input type="checkbox" data-k="${k}"></label>` : `<h3>${k}</h3>`).join('')}<p style="font-size:15px;line-height:1.35;color:#c9cdd6;margin:18px 0 0">Coches: DanielZhabotinsky (CC BY 4.0, modificados). Animaciones: Quaternius (CC0). Vecinos: Microsoft Rocketbox (MIT). Suelos: PNOA © IGN (CC BY 4.0).</p><button class="c">Volver al juego</button></div>`;
  document.body.append(el);
  const q = (s) => [...el.querySelectorAll(s)];
  const pinta = () => { q('[data-k]').forEach((i) => { i.checked = !!op[i.dataset.k]; }); q('[data-n]').forEach((b) => b.classList.toggle('on', b.dataset.n === op.nivel)); q('[data-m]')[0].checked = op.mojado === 2; q('#nxC')[0].value = op.corte * 100; };
  const abre = (si) => { el.classList.toggle('on', si); if (si) { document.exitPointerLock?.(); pinta(); q('button')[0].focus(); } else document.activeElement?.blur(); };
  const nivel = (n) => { Object.assign(op, { ultra: false }, NIVELES[n], { nivel: n }); window.__next?.aplica(); guarda(); pinta(); };
  el.onclick = (e) => { const b = e.target.closest('button'); if (e.target === el || b?.classList.contains('c')) return abre(false); if (b?.dataset.g) { const N = window.__next; if (g.S.inside || g.player.ocupado || g.S.mission) return avisa('Sal a la calle y termina la misión para usar el garaje'); abre(false); const F = { taller: () => N.taller.prueba(), saba: () => N.flota.saca('saba', '#ff4a12'), gym: () => N.pelea.ve(), carrera: () => N.carreras.ve() }; avisa(F[b.dataset.g]() ? { taller: 'Taller', saba: 'Un Saba V12 prestado. Cuídalo.', gym: 'Habla con Chema Roldán', carrera: 'Salida de las carreras' }[b.dataset.g] : b.dataset.g === 'gym' ? 'Baja del coche para entrar al gimnasio' : 'El coche aún se está cargando'); return; } if (b?.dataset.e) { const [n, h, w] = ESCENAS[b.dataset.e]; if (g.S.inside) return avisa('Sal a la calle para cambiar el momento del día'); g.setClock(h); g.setWeather(w); avisa(n); } if (b?.dataset.n) nivel(b.dataset.n); };
  el.oninput = (e) => { const i = e.target; if (i.id === 'nxC') { op.corte = i.value / 100; return; } if (i.dataset.k) op[i.dataset.k] = i.checked; else op.mojado = i.checked ? 2 : 1; guarda(); };
  // dentro del panel las teclas y los toques no llegan al juego
  for (const t of ['keydown', 'pointerdown', 'wheel']) el.addEventListener(t, (e) => { if (t === 'keydown' && (e.code === 'Escape' || e.code === 'KeyO')) abre(false); e.stopPropagation(); }, { passive: true });
  const bot = document.createElement('button'); bot.id = 'nxB'; bot.textContent = 'Next'; bot.title = 'Ajustes de Next (O)'; bot.onclick = () => abre(true); document.getElementById('menu')?.append(bot);
  const jugando = () => document.getElementById('start').style.display === 'none';
  addEventListener('keydown', (e) => { if (e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !jugando()) return; if (e.code === 'KeyO') abre(true); if (e.code === 'KeyT') { op.corte = op.corte ? 0 : .5; avisa(op.corte ? 'Izquierda: el juego de siempre · Derecha: Next' : 'Next completo'); } });
  // portada: en el móvil los controles se pliegan (los botones ya llevan su nombre) y no se anuncian teclas que no hay
  const keys = document.getElementById('keys'), tactil = document.body.classList.contains('touch');
  if (tactil && keys) { const d = document.createElement('details'); d.id = 'nxK'; d.innerHTML = '<summary>Cómo se juega</summary>'; keys.before(d); d.append(keys); }
  else { const t = document.createElement('p'); t.id = 'nxT'; t.textContent = 'Versión Next · O: ajustes · T: comparar con el de siempre'; keys?.before(t); }
  return { nivel, abre };
}
