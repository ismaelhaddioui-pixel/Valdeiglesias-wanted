// Salas de amigos: alguien crea una, pasa el código de seis letras y ya estáis juntos para quedar y correr.
// Va por la misma base de datos que el online del juego (Firebase, plan gratis), en online/salas/{código}. Hacen falta las reglas de
// nube/database.rules.json desplegadas. Cada uno escribe solo su ficha; el plan (quedada o carrera) lo propone cualquiera de la sala.
import { DE_SERIE, PIEZAS } from './taller.js';
import { PREMIOS } from './progreso.js';
import { leeNoche } from './noche.js';
const CLAVE = 'vw_sala', LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CAMPOS = ['pint', 'acab', 'vin', 'vcol', 'llanta', 'talla', 'via', 'caida', 'alto', 'aler', 'kit', 'cris', 'neon', 'placa'];
/** Sitios para quedar o para salir y llegar en una carrera. */
export const SITIOS = [['iglesia', 'Plaza de la Iglesia'], ['castillo', 'El castillo'], ['toros', 'Plaza de toros'], ['estacion', 'La estación'], ['piscina', 'La piscina'], ['supeco', 'El Supeco'], ['conchas', 'Las Conchas'], ['cristo', 'Ermita del Cristo'], ['sangre', 'Ermita de la Sangre'], ['rastra', 'La Rastraera'], ['lanchas', 'Las Lanchas'], ['guarro', 'Canto el Guarro'], ['pantano', 'El pantano'], ['cubil', 'El Cubil · garaje'], ['mansion', 'La mansión'], ['rave', 'La rave'], ['romeria', 'La romería']];
export const nombreSitio = (k) => SITIOS.find((s) => s[0] === k)?.[1] ?? k;
export const codigoNuevo = (azar = Math.random) => Array.from({ length: 6 }, () => LETRAS[Math.floor(azar() * LETRAS.length)]).join('');
/** Lo que teclea la gente: minúsculas, espacios, guiones, la O por el cero… Devuelve el código o null. */
export const leeCodigo = (t) => { const c = String(t ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 && [...c].every((x) => LETRAS.includes(x)) ? c : null; };
/** El coche tuneado en un texto corto, y al revés. Lo que llega de fuera no es de fiar: todo se comprueba. */
export const empaqueta = (modelo, m) => [modelo, ...CAMPOS.map((k) => { const v = m?.[k]; return v === undefined || v === null || v === DE_SERIE[k] ? '' : String(v).replace(/[|]/g, ''); })].join('|').replace(/\|+$/, '').slice(0, 140);
export function desempaqueta(t, modelos) {
  const [n, ...v] = String(t ?? '').split('|'); if (!modelos.includes(n)) return null; const m = {}, piezas = Object.fromEntries(Object.values(PIEZAS).flat().map((p) => [p[0], p]));
  CAMPOS.forEach((k, i) => { const x = v[i]; if (!x) return; const p = piezas[k]; if (p[2] === 'color') { if (/^#[0-9a-f]{6}$/i.test(x)) m[k] = x; } else if (p[2] === 'texto') m[k] = x.replace(/[^\p{L}\p{N} -]/gu, '').slice(0, 9); else { const o = p[3].find((q) => String(q[0]) === x); if (o) m[k] = o[0]; } }); return { modelo: n, mods: m };
}
/** Orden de una carrera: primero los que han llegado, por tiempo; luego los demás, por metros. L: [{ id, s, fin }]. */
export const clasifica = (L) => [...L].sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s) || (a.id < b.id ? -1 : 1));
/** Estado de cada uno: 'v|plan' va, 'n|plan' pasa, 'a|plan' ha llegado a la quedada, 'c|plan|metros|segundos' corre, 'p|plan|puntos|último alcanzado' juega. */
export const leeEstado = (t) => { const [k, p, s, f] = String(t ?? '').split('|'); return { k: 'vnacp'.includes(k) && k ? k : '', plan: +p || 0, s: +s || 0, fin: +f || 0 }; };

export const PLANES = ['quedada', 'carrera', 'batalla', 'golpe', 'airsoft', 'deriva', 'monte', 'caza', 'pesca'];

export function creaSalas(g, op, prog, flota, carreras, lugares) {
  const S = { codigo: null, gesto: '', estado: '', error: '', charla: [], voy: 0 }, X = new Map(); let D = {}, es = null, yo = '', off = 0, desf = -Infinity, entero = true, ocupado = false, ult = 0, enviado = '', nMsg = 0, ultMsg = '', vistos = {}, avisar = null, lento = 0, turno = 0, fallos = 0, llegado = 0, resultado = 0, pide = null;
  const N = () => g.nube, ahora = () => Date.now() + off, cambia = () => avisar?.();
  const I = document.createElement('div'); I.id = 'nxIn'; I.setAttribute('role', 'dialog'); I.setAttribute('aria-label', 'Plan de la sala'); I.innerHTML = '<p><b></b><span></span></p><button type="button" data-i="v">Voy</button><button type="button" data-i="n">Paso</button>'; document.body.append(I);
  const st = document.createElement('style'); st.textContent = `#nxIn{position:fixed;left:50%;transform:translateX(-50%);top:max(58px,env(safe-area-inset-top));z-index:15;display:none;align-items:center;gap:8px;max-width:94vw;padding:8px 8px 8px 16px;border-radius:10px;background:rgba(14,17,22,.96);color:#fff;font:600 17px/1.2 "Barlow Condensed","Arial Narrow",sans-serif}#nxIn.on{display:flex}#nxIn p{margin:0 8px 0 0}#nxIn b,#nxIn span{display:block;white-space:nowrap}#nxCu.largo{font-size:clamp(30px,6vw,56px);top:24%}#nxIn span{color:#c9ccd1;font-weight:500}#nxIn button{font:700 18px/1 "Barlow Condensed","Arial Narrow",sans-serif;min-height:46px;padding:0 18px;border:0;border-radius:8px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}#nxIn button:hover{background:rgba(255,255,255,.24)}#nxIn [data-i=v]{background:#1f9d57}#nxIn [data-i=v]:hover{background:#27b767}#nxIn button:focus-visible{outline:2px solid #ffd23f;outline-offset:2px}`; document.head.append(st);
  I.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) responde(b.dataset.i === 'v'); });
  const dice = (n, t) => { S.charla.push({ n, t }); if (S.charla.length > 40) S.charla.shift(); cambia(); };
  const coche = () => { const c = g.player.car; if (!c?.nxF) return ''; const m = c.mods?.nx ?? (c.ownId && g.S.cars[c.ownId]?.mods?.nx) ?? {}; return empaqueta(c.nxF.n, { ...m, pint: m.pint || c.nxF.look[1] }); };
  const vivos = () => Object.entries(D.j || {}).filter(([id, j]) => j && (id === yo || ahora() - (j.t || 0) < 25000)).sort((a, b) => a[0] < b[0] ? -1 : 1);

  async function manda(ruta, metodo, cuerpo) { await N().accToken(); const r = await fetch(N().onlURL('online/salas/' + S.codigo + ruta, '&print=silent'), { method: metodo, body: cuerpo && JSON.stringify(cuerpo) }); if (!r.ok) throw Object.assign(new Error('sala ' + r.status), { status: r.status }); }
  function ficha() { const p = D.plan, jg = p && S.voy === p.t && S.juego?.ficha(p.t); const mas = (S.gesto ? { g: S.gesto } : {}); if (jg) { const b = S.juego.bots?.(); return { c: coche(), e: jg, m: ultMsg, ...mas, b: b || null }; } const r = p?.k === 'carrera' && S.voy === p.t ? carreras.estado : null; return { c: coche(), e: S.fin && S.fin.plan === p?.t ? `c|${p.t}|${Math.round(S.fin.s)}|${S.fin.t.toFixed(1)}` : r && carreras.on ? `c|${p.t}|${Math.round(r.s)}` : p ? `${llegado === p.t ? 'a' : S.voy === p.t ? 'v' : S.paso === p.t ? 'n' : ''}|${p.t}` : '', m: ultMsg, b: null, ...mas }; }
  async function late() {
    if (!S.codigo || ocupado || document.hidden || S.estado === 'fuera') return; const f = ficha(), k = JSON.stringify(f), t = performance.now(), dt = t - ult; if (!entero && (k === enviado ? dt < 6000 : dt < (S.juego?.prisa ? 260 : 650))) return; ocupado = true; ult = t;
    try { await manda('/j/' + N().uid, entero ? 'PUT' : 'PATCH', { ...(entero ? { n: N().user } : {}), ...f, t: { '.sv': 'timestamp' } }); enviado = k; entero = false; fallos = 0; if (S.estado !== 'dentro') { S.estado = 'dentro'; S.error = ''; escucha(); cambia(); } }
    catch (e) { fallos++; entero = true; if (e.status === 401 || e.status === 403) { if (fallos > 2) { S.estado = 'fuera'; S.error = 'El servidor todavía no deja usar las salas. Hay que activarlas (reglas del online).'; cambia(); } else N().caduca(); } else { S.error = 'Sin conexión. Reintentando…'; cambia(); } } ocupado = false;
  }
  function pon(d, datos, junta) { const P = d.split('/').filter(Boolean); if (!P.length) { D = junta ? { ...D, ...datos } : datos || {}; return; } let o = D; for (const k of P.slice(0, -1)) o = o[k] ??= {}; const k = P[P.length - 1]; if (datos === null) delete o[k]; else o[k] = junta && o[k] && typeof o[k] === 'object' ? { ...o[k], ...datos } : datos; }
  function escucha() {
    es?.close(); const cod = S.codigo; yo = N().uid; N().accToken().then(() => {
      if (S.codigo !== cod) return; const q = es = new EventSource(N().onlURL('online/salas/' + cod)); const f = (junta) => (e) => { let d; try { d = JSON.parse(e.data); } catch { return; } if (d) { pon(d.path, d.data, junta); llega(); } }; q.addEventListener('put', f(false)); q.addEventListener('patch', f(true));
      q.addEventListener('auth_revoked', () => { N().caduca(); escucha(); }); q.addEventListener('cancel', () => { q.close(); if (S.codigo === cod) { entero = true; setTimeout(() => S.codigo === cod && S.estado === 'dentro' && es === q && escucha(), 3000); } }); q.onerror = () => { if (q.readyState === 2 && es === q && S.codigo === cod) setTimeout(() => es === q && S.codigo === cod && escucha(), 4000); };
    }).catch((e) => { S.error = e.message; cambia(); });
  }
  function llega() {
    const m = D.j?.[yo]; if (m?.t) { desf = Math.max(desf, m.t - Date.now()); off = desf; } // la hora del servidor: el eco que menos ha tardado es el que menos se equivoca
    for (const [id, j] of vivos()) { if (id === yo) continue; if (!vistos[id]) { vistos[id] = { m: j.m || '' }; dice('', `${j.n} está en la sala`); g.hint(`${j.n} está en la sala`, 2.6); } else if (j.m && j.m !== vistos[id].m) { vistos[id].m = j.m; const t = String(j.m).slice(String(j.m).indexOf('|') + 1); dice(j.n, t); g.hint(`${j.n}: ${t}`, 3.4); g.uiSnd('pickup'); } }
    for (const id in vistos) if (!vivos().some((v) => v[0] === id)) { dice('', `${X.get(id) ?? 'Alguien'} se ha ido`); delete vistos[id]; } for (const [id, j] of vivos()) X.set(id, j.n);
    for (const [id, j] of Object.entries(D.j || {})) if (id !== yo && j?.t < ahora() - 660000) { delete D.j[id]; fetch(N().onlURL(`online/salas/${S.codigo}/j/${id}`), { method: 'DELETE' }).catch(() => { }); } // fichas de quien se fue sin avisar
    const p = D.plan; if (p?.t && p.t !== S.visto && ahora() - p.t < 90000) { S.visto = p.t; if (p.de === yo) responde(true); else { const n = D.j?.[p.de]?.n ?? 'Alguien', J = S.juego?.JUEGOS[p.k], c = p.k === 'carrera' ? carreras.circuito(p.q) : null; if (!PLANES.includes(p.k)) return cambia(); if (J && S.noche?.sigue(p)) responde(true); else if (J) { const no = leeNoche(p.q); I.querySelector('b').textContent = no ? `${n} propone noche de juegos` : `${n} propone: ${J.n}`; I.querySelector('span').textContent = no ? `${no.n - no.i} pruebas y podio. Empieza: ${J.n}` : J.txt; I.classList.add('on'); turno = ['batalla', 'airsoft'].includes(p.k) ? Math.max(1, (p.h - ahora()) / 1000 - .4) : 25; g.uiSnd('success'); dice('', `${n} propone ${J.n}`); } else if (p.k !== 'carrera' || (c && p.h - ahora() > 4000)) { I.querySelector('b').textContent = c ? `${n} propone carrera` : `${n} propone quedada`; I.querySelector('span').textContent = c ? c.n : nombreSitio(p.q); I.classList.add('on'); turno = c ? (p.h - ahora()) / 1000 - 3 : 40; g.uiSnd('success'); dice('', `${n} propone ${c ? 'carrera: ' + c.n : 'quedada en ' + nombreSitio(p.q)}`); } } }
    cambia();
  }
  const donde = (k) => lugares.L.find((l) => l.id === k) ?? g.POI[k];
  function responde(si) {
    const p = D.plan; I.classList.remove('on'); if (!p) return; if (!si) { S.paso = p.t; return; } S.voy = p.t; S.fin = null;
    if (p.k === 'quedada') { const l = donde(p.q); if (!l) return; g.routeTo(l); g.banner('QUEDADA', nombreSitio(p.q), 2.8); return; }
    if (S.juego?.JUEGOS[p.k]) { S.noche?.acepta(p); if (ahora() - p.t > 90000 || !S.juego.empieza(p.k, { plan: p.t, falta: () => (p.h - ahora()) / 1000, modo: p.q })) S.voy = 0; return; }
    if (carreras.on) carreras.acaba(0); pide = p; prepara();
  }
  /** Coloca en la parrilla. Si el coche aún se está descargando, se vuelve a intentar hasta la hora de salida. */
  function prepara() {
    const p = pide; if (!p || S.voy !== p.t) { pide = null; return; } const L = vivos().map((v) => v[0]), ok = carreras.sal(p.q, { puesto: Math.max(0, L.indexOf(yo)), falta: () => (p.h - ahora()) / 1000, amigos: () => vivos().filter(([id, j]) => id !== yo && ['c', 'v'].includes(leeEstado(j.e).k) && leeEstado(j.e).plan === p.t).map(([id, j]) => ({ id, n: j.n, ...leeEstado(j.e) })), fin: (t, s) => { S.fin = { plan: p.t, t, s }; prog.da(PREMIOS.amigos, 'carrera con amigos'); entero = false; ult = 0; } }); if (ok) pide = null; else if (p.h - ahora() < 1500) { pide = null; S.voy = 0; g.hint('No te ha dado tiempo a la salida: el coche no había cargado', 3); }
  }
  /** Cuadro de la última carrera: [{ n, fin, s, yo }] o null. */
  function tabla() { const p = D.plan; if (p?.k !== 'carrera') return null; const L = vivos().map(([id, j]) => ({ id, n: j.n, yo: id === yo, ...leeEstado(id === yo ? ficha().e : j.e) })).filter((x) => x.k === 'c' && x.plan === p.t); return L.length ? clasifica(L) : null; }
  function entra(cod) {
    const n = N(); if (!n?.rt) { S.error = 'Para jugar con amigos entra antes en tu cuenta.'; cambia(); n?.openAcc(); return false; } const c = leeCodigo(cod); if (!c) { S.error = 'Ese código no vale: son seis letras o números.'; cambia(); return false; } sal(); S.codigo = c; S.estado = 'entrando'; S.error = ''; S.charla = []; D = {}; vistos = {}; desf = -Infinity; entero = true; ult = -1e9; fallos = 0; try { localStorage.setItem(CLAVE, c); } catch { /* modo privado */ } if (!g.ONL?.on) g.onlSet?.(true); late(); cambia(); return true;
  }
  function sal() { if (!S.codigo) return; const solo = vivos().length < 2; if (S.estado === 'dentro') { const c = S.codigo, u = N().uid, b = (r) => fetch(N().onlURL('online/salas/' + c + r), { method: 'DELETE', keepalive: true }).catch(() => { }); (solo && D.plan ? b('/plan') : Promise.resolve()).then(() => b('/j/' + u)); } es?.close(); es = null; S.codigo = null; S.estado = ''; D = {}; I.classList.remove('on'); try { localStorage.removeItem(CLAVE); } catch { /* modo privado */ } cambia(); }
  async function propone(k, q) { if (S.estado !== 'dentro' || !PLANES.includes(k)) return false; if (k === 'carrera' && !carreras.circuito(q)) return false; try { await manda('/plan', 'PUT', { de: N().uid, k, q, h: Math.round(ahora() + (k === 'carrera' ? 20000 : k === 'quedada' ? 0 : 12000)), t: { '.sv': 'timestamp' } }); return true; } catch { g.hint('No se ha podido avisar a la sala. Prueba otra vez.', 2.6); return false; } }
  function escribe(t) { t = String(t).replace(/\s+/g, ' ').trim().slice(0, 90); if (!t || S.estado !== 'dentro') return; ultMsg = ++nMsg + '|' + t; dice(N().user, t); late(); }
  // el coche de cada amigo, con su tuning: el juego dibuja a los demás con su coche de siempre y Next lo viste
  const modelos = () => Object.keys(flota.M); flota.quien = (malla) => { for (const id in g.ONL?.others || {}) if (g.ONL.others[id].car === malla) { const j = D.j?.[id]; return j?.c ? { id: id + j.c, ...desempaqueta(j.c, modelos()) } : null; } return null; };
  return Object.defineProperties(S, Object.getOwnPropertyDescriptors({
    entra, sal, propone, ahora, escribe, responde, tabla, crea: () => entra(codigoNuevo()), get yo() { return yo; }, get plan() { return D.plan ?? null; }, get voz() { return D.voz ?? null; }, senal: manda, get gente() { return vivos().map(([id, j]) => { const o = g.ONL?.others[id], e = leeEstado(j.e); return { id, n: j.n, yo: id === yo, coche: String(j.c || '').split('|')[0], e: e.plan === D.plan?.t ? e.k : '', plan: e.plan, s: e.s, fin: e.fin, r: String(j.e || '').split('|')[3] ?? '', nt: String(j.e || '').split('|')[4]?.split('.').map((v) => Math.max(0, Math.min(99, +v || 0))), b: id === yo ? '' : j.b, g: j.g, t: ahora() - (j.t || 0), d: o ? Math.hypot(o.tx - g.player.x, o.tz - g.player.z) : null, x: o?.tx, z: o?.tz }; }); }, alCambiar(f) { avisar = f; },
    /** Para el radar del juego. */
    get puntos() { return S.codigo ? S.gente.filter((p) => !p.yo && p.d !== null) : []; },
    antes(dt) {
      if (!S.codigo || !dt) return; if ((lento -= dt) > 0) return; lento = S.juego?.prisa ? .1 : .2; late(); if (pide) prepara(); if (turno > 0 && (turno -= lento) <= 0) I.classList.remove('on'); const p = D.plan, u = g.player;
      if (p?.k === 'quedada' && S.voy === p.t && llegado !== p.t) { const l = donde(p.q); if (l && Math.hypot(l.x - u.x, l.z - u.z) < 28) { llegado = p.t; prog.da(PREMIOS.quedada, 'quedada'); const n = S.gente.filter((x) => !x.yo && x.e === 'a').length; g.banner('YA ESTÁS', n ? `${n} ${n > 1 ? 'colegas' : 'colega'} en ${nombreSitio(p.q)}` : 'Eres el primero en llegar', 2.8); } }
      const t = tabla(); if (t && S.fin && resultado !== p.t && t.every((x) => x.fin)) { resultado = p.t; const i = t.findIndex((x) => x.yo); if (t.length > 1) { g.banner(i ? `${i + 1}.º DE ${t.length}` : '¡HAS GANADO!', t.map((x, k) => `${k + 1}. ${x.n} ${x.fin.toFixed(1)} s`).join(' · '), 6); dice('', 'Resultado: ' + t.map((x, k) => `${k + 1}. ${x.n} ${x.fin.toFixed(1)} s`).join(', ')); } }
      for (const id in g.ONL?.others || {}) { const o = g.ONL.others[id], j = D.j?.[id]; if (!o.car || o.car.userData.nxNom || !j) continue; const s = g.textSprite(j.n, .42, '#ffd23f', 'rgba(14,17,22,.7)'); s.position.y = 2.1; o.car.add(s); o.car.userData.nxNom = 1; }
    },
    /** Vuelve a la sala de la última vez (o a la del enlace ?sala=). */
    retoma() { const q = leeCodigo(new URLSearchParams(location.search).get('sala')); let c = q; try { c ??= leeCodigo(localStorage.getItem(CLAVE)); } catch { /* modo privado */ } if (c && N()?.rt) entra(c); else if (q) { S.error = 'Entra en tu cuenta y pulsa «Unirme».'; S.pendiente = q; } },
  }));
}
