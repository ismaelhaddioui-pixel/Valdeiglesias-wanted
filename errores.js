// Captura de errores de los jugadores. Se carga lo primero para enterarse también de los fallos al arrancar.
// Apunta cuatro cosas y las manda a Firestore (colección `errores`, reglas en nube/firestore.rules):
//   js      errores de JavaScript, promesas sin atrapar y console.error
//   archivo un archivo que no carga (script, estilo o imagen)
//   webgl   el móvil le quita la tarjeta gráfica al juego (pantalla en negro)
//   cierre  el navegador mató la página sin avisar (casi siempre por memoria). No se puede ver en el momento:
//           el juego deja un «latido» en localStorage y, al volver a abrirlo, se ve que se cortó a medias.
// No guarda el nombre ni la cuenta del jugador. Se ven en errores.html.
(function () {
  'use strict';
  const PROJECT = 'valdeiglesias-wanted', KEY = 'AIzaSyCHQ5uo2qTNKhIoUYRMSllrrD5hVrNvors';
  const LOCAL = /^(localhost|127\.|\[::1\]|$)/.test(location.hostname);
  const URL_ = window.__erroresURL || (LOCAL ? '' : `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/errores?key=${KEY}`);
  const COLA = 'vw_err_cola', VIVO = 'vw_vivo_', MAX_SESION = 10, MAX_COLA = 20;
  const T0 = Date.now(), azar = () => Math.random().toString(36).slice(2, 12);
  const leer = (st, k) => { try { return st.getItem(k); } catch (e) { return null; } };
  const poner = (st, k, v) => { try { st.setItem(k, v); } catch (e) { } };
  const quitar = k => { try { localStorage.removeItem(k); } catch (e) { } };
  const json = (s, d) => { try { return JSON.parse(s) || d; } catch (e) { return d; } };
  let ls = null, ss = null; try { ls = localStorage; ss = sessionStorage; } catch (e) { }
  if (!ls || !ss) { ls = ss = { getItem: () => null, setItem() { } }; }

  // número al azar por dispositivo, para saber si falla a uno o a todos
  let disp = leer(ls, 'vw_disp'); if (!disp) { disp = azar(); poner(ls, 'vw_disp', disp); }
  let pest = leer(ss, 'vw_pest'); if (!pest) { pest = azar(); poner(ss, 'vw_pest', pest); }
  const sesion = azar();
  let version = '';
  try { caches.keys().then(k => { version = k.filter(x => x.startsWith('vw-v')).sort().pop() || ''; latido(); }).catch(() => { }); } catch (e) { }

  // qué estaba pasando en el juego
  let fps = 0, cuadros = 0, tFps = performance.now(), parado = 0, tCuadro = 0;
  requestAnimationFrame(function cuenta(t) { requestAnimationFrame(cuenta); cuadros++; if (tCuadro && !document.hidden) parado = Math.max(parado, t - tCuadro); tCuadro = t; });
  document.addEventListener('visibilitychange', () => { tCuadro = 0; });
  function estado() {
    const e = { v: version, seg: Math.round((Date.now() - T0) / 1000) }; // v: con qué versión pasó (un cierre se manda ya con la siguiente)
    try {
      e.fps = fps; e.paron = Math.round(parado); e.pantalla = innerWidth + 'x' + innerHeight + '@' + devicePixelRatio;
      if (performance.memory) e.memMB = Math.round(performance.memory.usedJSHeapSize / 1048576);
      const g = window.__game, st = document.getElementById('start');
      e.fase = !g ? 'arrancando' : st && st.style.display !== 'none' ? (document.getElementById('go').disabled ? 'cargando' : 'inicio') : 'jugando';
      if (g) {
        const m = g.renderer.info.memory, r = g.renderer.info.render, S = g.S, p = g.player;
        Object.assign(e, { geos: m.geometries, texturas: m.textures, dibujos: r.calls, tris: r.triangles, calidad: S.hq ? 'alta' : 'baja', escala: g.resScale, x: Math.round(p.x), z: Math.round(p.z), sala: S.inside ? String(S.inside.id || S.inside) : '', coche: !!p.car, mision: S.mission ? String(S.mission.id || (S.mission.m && S.mission.m.id) || 'sí') : '' });
      }
    } catch (x) { }
    return e;
  }

  // ---------- mandar ----------
  let mandados = 0, enviando = false, cerrado = false, saliendo = false; const vistos = new Set();
  // al recargar o salir se cortan las descargas a medias: eso no son fallos
  addEventListener('beforeunload', () => { saliendo = true; setTimeout(() => { saliendo = false; }, 3000); });
  function informe(tipo, msg, pila, est) {
    if (saliendo) return;
    msg = String(msg || '').replace(/blob:\S+/g, 'blob:…').slice(0, 500); // los blob: cambian cada vez y saldrían como errores distintos
    const clave = tipo + msg; if (vistos.has(clave) || mandados >= MAX_SESION) return;
    vistos.add(clave); mandados++;
    const cola = json(leer(ls, COLA), []);
    cola.push({ tipo, msg, pila: String(pila || '').slice(0, 2000), estado: JSON.stringify(est || estado()).slice(0, 1500), ua: navigator.userAgent.slice(0, 300), disp, sesion, version, ts: Date.now() });
    poner(ls, COLA, JSON.stringify(cola.slice(-MAX_COLA))); mandar();
  }
  // lo que no se pueda mandar (sin conexión) se queda en la cola para la próxima vez
  async function mandar() {
    if (!URL_ || enviando || cerrado) return; enviando = true;
    try {
      for (let cola; (cola = json(leer(ls, COLA), [])).length;) {
        const d = cola[0], fields = {};
        for (const k in d) fields[k] = k === 'ts' ? { integerValue: String(d[k]) } : { stringValue: d[k] };
        const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }), keepalive: true });
        // si la nube no lo acepta (reglas o demasiados), no se insiste hasta la próxima vez que se abra; lo muy viejo se tira
        if (!r.ok && Date.now() - d.ts < 6 * 864e5) { cerrado = true; break; }
        const resto = json(leer(ls, COLA), []).filter(x => x.ts !== d.ts || x.msg !== d.msg); poner(ls, COLA, JSON.stringify(resto));
      }
    } catch (e) { }
    enviando = false;
  }

  // ---------- errores normales ----------
  addEventListener('error', e => {
    const t = e.target;
    if (t && t !== window && t.tagName) { const u = t.src || t.href; if (u && String(u).startsWith(location.origin)) informe('archivo', 'No carga ' + String(u).slice(location.origin.length)); return; }
    if (/-extension:/.test(e.filename || '') || /ResizeObserver loop/.test(e.message)) return;
    informe('js', e.message, (e.error && e.error.stack) || `${e.filename}:${e.lineno}:${e.colno}`);
  }, true);
  addEventListener('unhandledrejection', e => {
    const r = e.reason; if (r && r.name === 'AbortError') return; // un sonido cortado a medias no es un fallo
    informe('js', 'Promesa: ' + ((r && r.message) || r), r && r.stack);
  });
  const ce = console.error;
  console.error = function (...a) { ce.apply(console, a); try { const er = a.find(x => x instanceof Error); informe('js', a.map(x => x instanceof Error ? x.message : String(x)).join(' '), er ? er.stack : new Error().stack); } catch (e) { } };
  document.addEventListener('webglcontextlost', () => informe('webgl', 'El móvil ha quitado la gráfica al juego'), true);

  // ---------- cierres de golpe ----------
  const MIO = VIVO + sesion;
  let fuera = false;
  function latido() {
    if (fuera) return;
    const ahora = performance.now(); fps = Math.round(cuadros * 1000 / Math.max(1, ahora - tFps)); cuadros = 0; tFps = ahora;
    poner(ls, MIO, JSON.stringify({ t: Date.now(), pest, oculto: document.hidden, estado: estado() })); parado = 0;
  }
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(VIVO)) continue;
      const v = json(leer(ls, k), {}), edad = Date.now() - (v.t || 0);
      // latido reciente de otra pestaña: puede seguir abierta, se mira la próxima vez
      if (v.pest !== pest && edad < 90000) continue;
      quitar(k);
      // si estaba en segundo plano, que el móvil lo cierre es normal
      if (!v.oculto && v.estado && edad < 6 * 864e5) informe('cierre', 'El juego se cerró de golpe (' + v.estado.fase + ')', '', Object.assign(v.estado, { hace: Math.round(edad / 1000) }));
    }
  } catch (e) { }
  latido(); setInterval(latido, 4000);
  document.addEventListener('visibilitychange', latido);
  addEventListener('pagehide', () => { fuera = true; quitar(MIO); });
  addEventListener('pageshow', e => { if (e.persisted) { fuera = false; latido(); } });
  addEventListener('online', mandar);
  setTimeout(mandar, 3000);
  window.__errores = { informe, estado, cola: () => json(leer(ls, COLA), []) };
})();
