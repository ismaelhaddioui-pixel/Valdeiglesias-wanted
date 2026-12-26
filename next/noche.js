// Noche de juegos: cinco pruebas seguidas con la sala, puntos que se suman y podio en el ruedo. Se acepta una vez y lo demás va solo.
// Cada prueba es un plan normal de la sala con q = 'noche.total.número.semilla'; la siguiente la lanza el primero de la lista que siga dentro.
import { dado } from './dado.js';
import { Molde } from './molde.js';
const T = globalThis.window?.THREE, D = globalThis.document;
const SITIO = (g) => g.POI.toros.rp ?? g.POI.toros; // el podio, en el ruedo
export const PUNTOS = [5, 3, 2, 1], BOTE = [4000, 2000, 1000, 500];
/** Orden de las pruebas: igual para todos, sin repetir y con la batalla para cerrar. */
export function orden(sem, n) { const a = dado(sem), L = ['airsoft', 'deriva', 'monte', 'caza', 'golpe']; for (let i = L.length - 1; i > 0; i--) { const j = a() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return [...L.slice(0, Math.max(1, n) - 1), 'batalla']; }
export function leeNoche(q) { const m = /^noche\.([2-6])\.([0-5])\.([0-9a-z]{1,7})$/.exec(String(q ?? '')); return m && +m[2] < +m[1] ? { n: +m[1], i: +m[2], sem: parseInt(m[3], 36) } : null; }
/** Clasificación general: L = [{ id, n, tot }]; con empate, siempre en el mismo orden en todos los móviles. */
export const general = (L) => [...L].sort((a, b) => b.tot - a.tot || (a.id < b.id ? -1 : 1));
export const reparte = (puesto, gana) => PUNTOS[Math.min(puesto, 3)] + (gana ? 2 : 0);

export function creaNoche(g, op, { salas, grupo, prog, gestos, fuegos }) {
  const p = g.player, H = D.createElement('div'), st = D.createElement('style'); let N = null, pod = null, tL = 0;
  st.textContent = '#nxNo{position:fixed;inset:auto 0 max(9vh,20px);z-index:11;display:none;justify-content:center;pointer-events:none;font:700 20px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;color:#fff}#nxNo.on{display:flex}#nxNo>div{width:min(430px,92vw);background:rgba(9,11,15,.9);padding:14px 18px 12px;pointer-events:auto}#nxNo h3{margin:0 0 8px;font:400 30px/1 Anton,"Arial Narrow",sans-serif;text-transform:uppercase}#nxNo h3 small{display:block;margin-top:5px;font:600 17px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;color:#ffd23f;text-transform:none}#nxNo ol{list-style:none;margin:0;padding:0}#nxNo li{display:flex;gap:12px;padding:5px 0;border-top:1px solid #fff2}#nxNo li.yo{color:#ffd23f}#nxNo li b{margin-left:auto;font:400 22px/1 Anton,"Arial Narrow",sans-serif}#nxNo li em{font-style:normal;color:#9fe0b4;min-width:34px;text-align:right}#nxNo button{margin-top:8px;min-height:44px;border:0;background:#fff2;color:#fff;font:inherit;padding:0 16px;cursor:pointer}body.nxPod #nxNo{justify-content:flex-end;right:max(16px,env(safe-area-inset-right))}body.nxPod #nxNo>div{width:min(320px,44vw)}@media(orientation:portrait){body.nxPod #nxNo{justify-content:center;right:0}body.nxPod #nxNo>div{width:92vw}}body.nxPod :is(#radarw,#mis,#nxQue,#weap,#nxMira,#bars,#cruz,#onlBadge,#joy,#btns,#hint){visibility:hidden!important}@media(max-height:520px){#nxNo{bottom:8px}#nxNo>div{padding:8px 14px}#nxNo h3{font-size:22px}#nxNo li{padding:2px 0;font-size:17px}}'; D.head.append(st); H.id = 'nxNo'; H.innerHTML = '<div><h3></h3><ol></ol><button type="button">Salir de la noche</button></div>'; D.body.append(H); H.querySelector('button').onclick = () => fuera();
  const suyos = () => salas.gente.filter((q) => q.yo || q.plan === N.plan), lista = () => general(suyos().map((q) => ({ id: q.id, n: q.yo ? 'Tú' : q.n, yo: q.yo, tot: q.yo ? N.tot : q.nt?.[0] ?? 0, mas: q.yo ? N.mas : 0, ya: q.yo ? N.ronda > N.i : (q.nt?.[1] ?? 0) > N.i })));
  const lanza = (i) => salas.propone(orden(N.sem, N.n)[i], `noche.${N.n}.${i}.${N.sem.toString(36)}`);
  function pinta() {
    const L = lista(), fin = N.i + 1 >= N.n, falta = L.filter((q) => !q.ya); const h = H.querySelector('h3'); h.textContent = pod ? 'Clasificación final' : `Prueba ${N.i + 1} de ${N.n}`; const s = D.createElement('small'); s.textContent = pod ? `${L[0].yo ? 'Ganas tú' : 'Gana ' + L[0].n}. ${pod.e ? `Te llevas ${pod.e} €` : ''}` : falta.length ? `Esperando a ${falta.map((q) => q.n).join(' y ')}` : fin ? 'Todos al ruedo' : `Ahora: ${grupo.JUEGOS[orden(N.sem, N.n)[N.i + 1]].n}`; h.append(s);
    H.querySelector('ol').replaceChildren(...L.map((q, i) => { const l = D.createElement('li'); if (q.yo) l.className = 'yo'; const a = D.createElement('span'), b = D.createElement('b'); a.textContent = `${i + 1}. ${q.n}`; b.textContent = q.tot; l.append(a); if (q.mas && !pod) { const e = D.createElement('em'); e.textContent = `+${q.mas}`; l.append(e); } l.append(b); return l; })); H.querySelector('button').textContent = pod ? 'Seguir a lo mío' : 'Salir de la noche';
  }
  function fuera() { quitaPodio(); N = null; H.classList.remove('on'); }
  function podio() {
    const L = lista(), i = L.findIndex((q) => q.yo), c = SITIO(g), m = new Molde(), y = g.hgt(c.x, c.z), P = [[0, 1.1, '#d9a62b'], [-1.9, .75, '#c3c8cc'], [1.9, .45, '#a9713d']]; for (const [x, h, col] of P) { m.caja(x, 0, 0, 1.7, h, 1.7, '#22262d'); m.caja(x, h, 0, 1.8, .07, 1.8, col); } const o = new T.Mesh(m.hecho(), g.matCar); o.userData.nxP = true; o.position.set(c.x, y, c.z); g.scene.add(o); D.body.classList.add('nxPod'); const e = i >= 0 ? BOTE[Math.min(3, i)] : 0;
    const q = P[i]; pod = { o, c, y, e, t: 0, i, x: c.x + (q ? q[0] : -3.4 + (i - 3) * 1.4), z: c.z + (q ? 0 : 2.4), h: q ? q[1] + .08 : 0 }; if (p.car) g.enterExit(); p.ocupado = true; fuegos.lanza(c.x, c.z - 30, 18); g.S.money += e; g.updMoney(); const n = prog.nx().grupo ??= {}; n.noches = (n.noches ?? 0) + 1; if (!i) n.podios = (n.podios ?? 0) + 1; prog.da(200, 'noche de juegos'); g.save(); g.banner(i ? 'FIN DE LA NOCHE' : '¡GANAS LA NOCHE!', i ? `${i + 1}.º de ${L.length}` : 'El pueblo es tuyo hasta mañana', 4); g.uiSnd('success');
  }
  function quitaPodio() { if (!pod) return; D.body.classList.remove('nxPod'); g.scene.remove(pod.o); pod.o.geometry.dispose(); pod = null; p.ocupado = false; p.y = g.hgt(p.x, p.z) + .05; p.g.userData.accion = null; }
  grupo.alAcabar = (r) => { if (!N || r.plan !== N.plan || N.ronda > N.i) return; const M = N; M.cuenta = r.deja ? .1 : 3; M.gana = r.gana; M.deja = r.deja; };
  grupo.cola = () => N ? `|${N.tot}.${N.ronda}` : '';
  return { get N() { return N; }, get pod() { return pod; }, get on() { return !!pod; }, fuera, orden,
    /** Propone la noche entera a la sala. */
    empieza(n = 5) { if (salas.estado !== 'dentro' || salas.gente.length < 2) return false; N = { n, i: 0, sem: Math.random() * 6e9 % 2e9 | 0, tot: 0, ronda: 0, mas: 0, plan: 0 }; return lanza(0); },
    /** ¿Este plan es la siguiente prueba de la noche en la que ya estoy? Entonces no se pregunta. */
    sigue(q) { const e = leeNoche(q.q); return !!(e && N && N.sem === e.sem && N.plan && e.i === N.i + 1 && !pod); },
    acepta(q) { const e = leeNoche(q.q); if (!e) { if (N) fuera(); return; } if (!N || N.sem !== e.sem) N = { ...e, tot: 0, mas: 0 }; Object.assign(N, { i: e.i, ronda: e.i, plan: q.t, h: q.h, cuenta: 0, lanzada: 0, listo: 0 }); H.classList.remove('on'); },
    camara(cam) { const a = .5 + Math.sin(pod.t * .25) * .7; cam.position.set(pod.c.x + Math.sin(a) * 7.5, pod.y + 2.5, pod.c.z + Math.cos(a) * 7.5); cam.lookAt(pod.c.x, pod.y + 1.5, pod.c.z); if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); },
    antes(dt) {
      if (!N || !(dt > 0)) return; if (!salas.codigo) return fuera(); if (pod) { pod.t += dt; p.x = pod.x; p.z = pod.z; p.y = pod.y + pod.h; p.vx = p.vz = p.vy = 0; p.yaw = 0; p.g.position.set(p.x, p.y, p.z); p.g.rotation.y = 0; if (!pod.b && pod.t > .6) { pod.b = 1; gestos.obliga(pod.i > 2 ? 'h' : 'b'); } if (pod.t > 40) return fuera(); }
      if (N.cuenta > 0 && (N.cuenta -= dt) <= 0) { const L = grupo.tabla(), i = Math.max(0, L.findIndex((q) => q.yo)); N.mas = N.deja ? 0 : grupo.JUEGOS[orden(N.sem, N.n)[N.i]].coop ? (N.gana ? 4 : 0) : L[i]?.pts > 0 || N.gana ? reparte(i, N.gana) : 0; N.tot += N.mas; N.ronda = N.i + 1; H.classList.add('on'); }
      if (N.ronda <= N.i || (tL -= dt) > 0) return; tL = .5; pinta(); if (pod) return; const L = lista(), todos = L.every((q) => q.ya), tope = salas.ahora() > N.h + (grupo.JUEGOS[orden(N.sem, N.n)[N.i]].s + 14) * 1000; if (!todos && !tope) return; N.listo = (N.listo ?? 0) + .5; if (N.listo < 3) return; if (N.i + 1 >= N.n) { N.listo = 0; return podio(); }
      const S = suyos(), k = S.findIndex((q) => q.yo); if (N.lanzada !== N.i + 1 && N.listo > 3 + k * 6) { N.lanzada = N.i + 1; N.listo = 0; const i = N.i + 1; Promise.resolve(lanza(i)).then((ok) => { if (!ok && N) N.lanzada = 0; }); }
    } };
}
