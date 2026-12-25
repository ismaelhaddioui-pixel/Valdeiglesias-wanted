// Que siempre sepas qué hacer: círculos en la calle donde hay algo, una tarjeta para aceptar o pasar, trabajillos que van saliendo
// cerca de ti, los avisos del pueblo marcados en el mapa y una lista con todo (misiones, trabajillos, tu casa, armas, mecánico…).
const T = window.THREE, R = Math.random, D = window.document, ID = 'curro-';
export const TIPOS = {
  historia: { c: '#ff7b00', s: 'H', n: 'Historia' }, mision: { c: '#ffd23f', s: 'M', n: 'Encargo' }, curro: { c: '#37d67a', s: '€', n: 'Trabajillo' }, suceso: { c: '#ff4a3d', s: '!', n: 'Está pasando' },
  gente: { c: '#c77dff', s: '?', n: 'Alguien te busca' }, casa: { c: '#2ecc71', s: '⌂', n: 'Tu casa' }, sitio: { c: '#5ec8ff', s: '·', n: 'Sitio' },
};
/** Lo que paga un trabajillo: algo fijo, lo que haya de camino y un poco más según tu nivel. */
export const cobra = (base, metros, nivel = 1) => Math.round((base + metros * .28) * (1 + Math.min(12, nivel - 1) * .06) / 10) * 10;
/** Distancia para leerla de un vistazo. */
export const lejos = (m) => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
/** ¿Está tan cerca (y tan despacio, si va en coche) como para ofrecérselo? */
export const alPie = (d, enCoche, v = 0) => enCoche ? d < 6 && v < 7 : d < 3.4;

export function creaGuia(g, op, { guion: G, cronica, incendio, prog, extra }) {
  const S = g.S, P = g.POI, $ = (id) => D.getElementById(id), tactil = D.body.classList.contains('touch'), dist = (q) => Math.hypot(q.x - g.player.x, q.z - g.player.z);
  // ---------- interfaz ----------
  const st = D.createElement('style'); st.textContent = `#nxOf,#nxGu{font-family:Barlow Condensed,Arial Narrow,sans-serif;color:#fff;-webkit-user-select:none;user-select:none}
#nxOf{position:fixed;left:50%;top:max(58px,13vh);transform:translate(-50%,-14px);opacity:0;pointer-events:none;transition:.18s;z-index:9;width:min(370px,64vw);background:#0d1016eb;border-left:5px solid var(--c);border-radius:10px;padding:10px 14px 12px;box-shadow:0 10px 34px #0008}#nxOf.on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}#nxOf small{font-size:13px;color:var(--c);font-weight:700;letter-spacing:.04em}#nxOf b{display:block;font-size:22px;line-height:1.1;margin:1px 0 3px}#nxOf p{margin:0 0 9px;font-size:16px;line-height:1.22;color:#e6e8ec}#nxOf div{display:flex;gap:8px}#nxOf button,#nxGu button{font:700 17px Barlow Condensed,Arial Narrow,sans-serif;border:0;border-radius:9px;min-height:44px;padding:0 14px;color:#fff;background:#ffffff1f;cursor:pointer}#nxOf .si{background:var(--c);color:#14110a;flex:1.4}#nxOf .no{flex:1}#nxOf i{position:absolute;left:0;bottom:0;height:3px;background:var(--c);width:100%;transform-origin:left;border-radius:0 0 0 9px}
@media(orientation:portrait){#nxOf{width:86vw;top:96px}}
#nxQue{position:absolute;left:0;right:0;bottom:-40px;height:36px;border:0;border-radius:9px;background:#0d1016b8;color:#ffd23f;font:700 16px Barlow Condensed,Arial Narrow,sans-serif;pointer-events:auto;cursor:pointer;text-shadow:none}
#nxGu{position:fixed;inset:0;z-index:45;background:#0a0d13f5;display:none;flex-direction:column}#nxGu.on{display:flex}#nxGu header{display:flex;align-items:center;gap:8px;padding:max(10px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) 8px max(16px,env(safe-area-inset-left))}#nxGu h2{margin:0;font-size:26px;flex:1}#nxGu nav{display:flex;gap:6px;overflow-x:auto;padding:0 max(16px,env(safe-area-inset-left)) 8px}#nxGu nav button{white-space:nowrap;flex:none}#nxGu nav .es{background:#ffd23f;color:#17120a}
#nxGu ul{list-style:none;margin:0;padding:0 max(16px,env(safe-area-inset-left)) 24px;overflow:auto;flex:1;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:8px;align-content:start}#nxGu li{display:flex;align-items:center;gap:11px;background:#ffffff10;border-radius:11px;padding:8px 10px}#nxGu li>i{flex:none;width:34px;height:34px;border-radius:50%;background:var(--c);color:#14110a;font:800 20px/34px Arial,sans-serif;text-align:center}#nxGu li>div{flex:1;min-width:0}#nxGu li b{font-size:18px;line-height:1.1;display:block}#nxGu li span{font-size:15px;color:#c3c9d2;line-height:1.15;display:block}#nxGu li .va{background:#ffd23f;color:#17120a}#nxGu li.fin{opacity:.5}#nxGu li.nada{grid-column:1/-1;font-size:17px}
#nxMC{position:absolute;left:0;right:0;top:54px;display:flex;justify-content:safe center;padding:0 12px;gap:6px;overflow-x:auto;z-index:3}#nxMC button{flex:none;font:700 15px Barlow Condensed,Arial Narrow,sans-serif;color:#fff;background:#0d1016e6;border:1px solid #ffffff30;border-radius:18px;min-height:38px;padding:0 13px;cursor:pointer}`; D.head.append(st);
  const of = D.createElement('div'); of.id = 'nxOf'; of.className = 'ver'; of.setAttribute('role', 'dialog'); D.body.append(of);
  const gu = D.createElement('div'); gu.id = 'nxGu'; gu.className = 'ver'; gu.setAttribute('role', 'dialog'); gu.setAttribute('aria-label', 'Qué hago'); D.body.append(gu);
  let of1 = null, ab = false, pes = 'ahora', t = 0, tC = 3, fuAnt = null, puntos = [], radar = [], gente = [], quiet = 0; const pasa = new Set(), curros = [], letras = new Map();

  // ---------- la tarjeta ----------
  /** o: { tipo, n, txt, si, no, al(), alNo(), seg } */
  function ofrece(o) {
    of1 = o; o.t = o.seg ?? 0; const q = TIPOS[o.tipo]; of.style.setProperty('--c', q.c); of.innerHTML = `<small></small><b></b><p></p><div><button class="si"></button><button class="no"></button></div>${o.seg ? '<i></i>' : ''}`;
    of.children[0].textContent = q.n + (o.pay ? ` · ${o.pay.toLocaleString('es-ES')} €` : ''); of.children[1].textContent = o.n; of.children[2].textContent = o.txt ?? ''; const [a, b] = of.querySelectorAll('button'); a.textContent = (o.si ?? 'Aceptar') + (tactil ? '' : ' (Intro)'); b.textContent = (o.no ?? 'Ahora no') + (tactil ? '' : ' (Retroceso)');
    a.onclick = () => contesta(true); b.onclick = () => contesta(false); of.classList.add('on'); g.beep(740, .07, 'triangle', .14);
  }
  function contesta(si) { const o = of1; if (!o) return; cierraOf(); g.uiSnd('click'); if (si) o.al?.(); else o.alNo?.(); }
  function cierraOf() { of1 = null; of.classList.remove('on'); }
  addEventListener('keydown', (e) => {
    if (/INPUT|TEXTAREA/.test(e.target?.tagName)) return; if (ab && (e.code === 'Escape' || e.code === 'KeyJ')) { e.stopImmediatePropagation(); return cierra(); }
    if (of1 && !g.uiOpen() && (e.code === 'Enter' || e.code === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); contesta(e.code === 'Enter'); } else if (e.code === 'KeyJ' && !e.repeat && !g.uiOpen()) { e.stopImmediatePropagation(); abre(); }
  }, true);

  // ---------- trabajillos ----------
  const calle = (x, z, r = 60) => { const q = g.nearSeg(x, z, r, (s) => s.drive && s.w > 3.5); if (!q) return null; const s = q.s, o = Math.max(0, s.w / 2 - 1.7); return { x: s.ax + s.dx * q.t - s.dz * o, z: s.az + s.dz * q.t + s.dx * o, n: s.name || '' }; };
  const ruido = (de, a, b) => { for (let i = 0; i < 14; i++) { const an = R() * 6.283, d = a + R() * (b - a), q = calle(de.x + Math.cos(an) * d, de.z + Math.sin(an) * d); if (q) { const l = Math.hypot(q.x - de.x, q.z - de.z); if (l > a * .75 && l < b * 1.2) return q; } } return null; };
  const destino = (de, a, b) => { const L = Object.values(P).filter((p) => p?.name && !/^(q_|d_)/.test(p.id ?? '') && p.kind !== 'nx' && (() => { const d = Math.hypot(p.x - de.x, p.z - de.z); return d > a && d < b; })()); if (!L.length) return null; const p = g.pickM(L); p.rp ??= g.roadPointNear(p); return p; };
  const enCoche = () => { const c = g.player.car; return !!c && !c.bike && !c.agua && !c.aire && !c.tren; };
  const fin = (xp) => G.haz('Hecho', () => prog.da(xp, 'trabajillo'), () => true);
  const TARDE = ['¿Esto venía andando?', 'Ya he cenado, desayunado y me he divorciado.', 'Una estrella. Y porque no hay media.'];
  const CARGA = {
    comida: { n: 'Reparto de kebabs', txt: 'Calentitos y con todo.', golpe: 'Se ha volcado la salsa', f: ['¡Ole! Y con la salsa dentro de la bolsa, como debe ser.', 'Pedí sin cebolla. Da igual, pasa y cenas.', 'Toma, para gasolina. O para lo que tú ya sabes.', 'Si no llegas, me como al gato. Es broma. Creo.'] },
    paquetes: { n: 'Paquetería Rayo', txt: 'Cajas que no se pueden golpear. Ni mirar mucho.', golpe: 'Eso ha sonado a vajilla', f: ['¡Mi faja reductora! No la dejes con el vecino, que se la pone.', '¿Esto vibra? Ah, sí. Es… un despertador.', 'Firma tú por mí, que estoy en calzoncillos.', 'Llevo tres años esperando esta batidora.'] },
    vino: { n: 'Garnacha a domicilio', txt: 'Vino de la tierra para gente con sed.', golpe: 'Una botella menos', f: ['Llegas a tiempo: solo nos quedaban once.', 'Es para cocinar. Cocino mucho. De noche. Solo.', 'Pasa, pasa, que hay que comprobar que no esté picado.', '¿Solo una caja? ¿Quién se ha muerto?'] },
  };
  const CURROS = {
    paquete(q) { const p = destino(q, 180, 800); if (!p) return; const d = Math.hypot(p.x - q.x, p.z - q.z), id = p.id ?? Object.keys(P).find((k) => P[k] === p); return { n: 'Paquete sin preguntas', txt: `Llévalo a ${p.name} antes de que se acabe el tiempo.`, pay: cobra(90, d, prog.nivel), steps: [{ to: id, txt: `Lleva el paquete a ${p.name}`, k: 1.2 }, fin(50)] }; },
    taxi(q) { const p = destino(q, 250, 1100); if (!p) return; const d = Math.hypot(p.x - q.x, p.z - q.z), C = [[['Pasajero', 'Tira, que llego tarde a mi propia boda.'], ['Tú', '¿En chándal?'], ['Pasajero', 'Es la tercera.']], [['Pasajera', 'Al que me ha dejado plantada lo llevas tú luego. Al río.'], ['Tú', 'Eso va con suplemento.']], [['Pasajero', '¿Tú no eres el de los líos?'], ['Tú', 'Yo soy el del taxi.'], ['Pasajero', 'Peor me lo pones.']]]; return { n: 'Taxi pirata', txt: `Hay que llevar a alguien a ${p.name}. Necesitas un coche.`, pay: cobra(120, d, prog.nivel), steps: [G.haz('Súbete a un coche', null, () => enCoche()), G.ve(() => p.rp, `Lleva al pasajero a ${p.name}`, { r: 11, charla: g.pickM(C), en: enCoche, aviso: 'El pasajero va en el coche' }), fin(60)] }; },
    deuda(q) { const s = ruido(q, 90, 260); if (!s) return; const n = 2 + Math.min(3, prog.nivel / 3 | 0); return { n: 'Una deuda pendiente', txt: `Unos morosos paran por ${s.n || 'aquí cerca'}. Recuérdales lo que deben.`, pay: cobra(220, n * 120, prog.nivel), steps: [G.ve(() => s, 'Ve a buscar a los morosos', { r: 30 }), G.pelea(() => s, n, 'Moroso', 'Cobra la deuda', { armas: prog.nivel > 3 ? 1 : 0, r: 5 }), fin(80)] }; },
    fugitivo(q) { const s = ruido(q, 140, 380); if (!s) return; return { n: 'Se busca', txt: `Un fugitivo armado anda por ${s.n || 'el pueblo'}. Hay recompensa.`, pay: cobra(380, 300, prog.nivel), steps: [G.ve(() => s, 'Encuentra al fugitivo', { r: 34 }), G.pelea(() => s, 1, 'Fugitivo', 'Ten cuidado: va armado', { armas: 1, arma: 'revolver', mas: prog.nivel > 2 ? 2 : 0, r: 5 }), fin(90)] }; },
    contra(q) {
      const L = []; let a = q; for (let i = 0; i < 6; i++) { const b = ruido(a, 90, 190); if (!b) break; L.push(b); a = b; } if (L.length < 4) return; let m = 0; a = q; for (const b of L) { m += Math.hypot(b.x - a.x, b.z - a.z); a = b; }
      return { n: 'Contrarreloj', txt: `${L.length} puntos por el pueblo, ${lejos(m)}. Con coche, claro.`, pay: cobra(200, m, prog.nivel), steps: [G.haz('Súbete a algo con ruedas', null, () => !!g.player.car), G.haz('¡Corre!', (x) => { x.i = 0; x.q = Math.round(m * 1.45 / 12 + 18); G.guia(L[0]); g.banner('¡YA!', '', 1.2); }, (dt, x) => { x.q -= dt; if (x.q <= 0) return G.fin('fail'); if (dist(L[x.i]) < 9) { x.i++; g.beep(980, .12, 'triangle', .25); if (x.i >= L.length) return G.fin(true); G.guia(L[x.i]); } x.txt = `Punto ${x.i + 1} de ${L.length} · ${Math.ceil(x.q)} s`; return false; }, 'Se acabó el tiempo'), fin(80)] };
    },
    encargo(q) {
      const c = g.cars.filter((k) => k.mode === 'parked' && !k.mine && !k.ownId && !k.burnt && !k.noSteal && !k.bike && !k.police && Math.hypot(k.x - q.x, k.z - q.z) < 170 && Math.hypot(k.x - q.x, k.z - q.z) > 25); if (!c.length || !P.d_dealer) return; const k = g.pickM(c), d = Math.hypot(P.d_dealer.x - k.x, P.d_dealer.z - k.z);
      return { n: 'Coche por encargo', txt: 'Alguien quiere ese coche en concreto. Cógelo y llévalo al polígono sin destrozarlo.', pay: cobra(320, d, prog.nivel), steps: [G.haz('Roba el coche marcado', () => { k.keep = true; G.guia(k); }, () => !g.cars.includes(k) || k.burnt ? G.fin('fail') : g.player.car === k ? G.fin(true) : false, 'Ese coche ya no existe'), G.ve(() => calle(P.d_dealer.x, P.d_dealer.z) ?? P.d_dealer, 'Llévalo al polígono', { r: 13, en: () => g.player.car === k, aviso: 'Falta el coche', falla: () => !g.cars.includes(k) || k.burnt || k.hp <= 0, failTxt: 'Te lo has cargado' }), G.haz('Entregado', () => { k.keep = false; prog.da(80, 'trabajillo'); }, () => true)] };
    },
    reparto(q) {
      const k = g.pickM(Object.keys(CARGA)), C = CARGA[k], L = []; let a = q, m = 0; for (let i = 0; i < 4; i++) { const b = ruido(a, 90, 300); if (!b) break; m += Math.hypot(b.x - a.x, b.z - a.z); L.push(b); a = b; } if (L.length < 3) return; let prop = 0; const F = [...C.f].sort(() => R() - .5);
      return { n: C.n, txt: `${C.txt} ${L.length} entregas, ${lejos(m)}. Cuanto antes, más propina.`, pay: cobra(160, m, prog.nivel), steps: [G.haz('Súbete a algo con ruedas', () => { prop = 0; }, () => !!g.player.car && !g.player.car.aire), ...L.map((b, i) => G.haz(`Entrega ${i + 1} de ${L.length}`, (x) => { const d = i ? Math.hypot(b.x - L[i - 1].x, b.z - L[i - 1].z) : dist(b); x.q = x.q0 = Math.round(d * 1.45 / 11 + 16); x.hp = g.player.car?.hp ?? 100; G.guia(b); }, (dt, x) => { x.q -= dt; const c = g.player.car; if (c && c.hp < x.hp - 18) { x.hp = c.hp; x.q -= 5; g.hint(`${C.golpe} (−5 s)`, 1.8); } x.txt = `Entrega ${i + 1} de ${L.length}${b.n ? ' · ' + b.n : ''} · ${x.q > 0 ? Math.ceil(x.q) + ' s' : 'llegas tarde'}`; if (dist(b) > 8) return false; const e = Math.round(Math.max(0, x.q / x.q0) * 70); prop += e; if (e) { S.money += e; g.updMoney(); } g.beep(980, .12, 'triangle', .25); g.hint(`${g.pickM(['Cliente', 'Clienta'])}: «${x.q > 0 ? F[i % F.length] : g.pickM(TARDE)}»${e ? ` +${e} €` : ''}`, 3.4); return G.fin(true); })), G.haz('Reparto hecho', () => { prog.da(70, 'reparto'); if (prop) g.hint(`${prop} € en propinas`, 2.6); }, () => true)] };
    },
    banda(q) {
      const s = ruido(q, 120, 420), b = P.cubil?.rp ?? P.cubil; if (!s || !b) return; const C = g.pickM([['La bolsa de deporte', 'Fonsi', 'No la abras.', '¿Qué lleva?', 'Los calcetines de Papi. Por eso no la abras.'], ['El jamón robado', 'Papi', 'Es un jamón de testigo protegido.', '¿Un jamón testigo?', 'Lo vio todo desde el gancho.'], ['La mesa de mezclas', 'Fuki', 'Se la ganamos a los de Pelayos al parchís.', '¿Y por qué nos disparan?', 'Porque hicimos trampas.']]);
      return { n: C[0], txt: 'Encargo de la banda: recógelo, que no te pillen y llévalo a casa.', pay: cobra(520, Math.hypot(s.x - b.x, s.z - b.z), prog.nivel), steps: [G.recoge('Recoge el paquete', () => [[s.x, s.z, '#2b2f34']]), G.haz('Súbete a un coche', null, () => enCoche()), G.haz('¡Os han visto!', () => { G.persiguen(prog.nivel > 4 ? 2 : 1, 'riverside', { punt: .25 }); G.habla([[C[1], C[2]], ['Tú', C[3]], [C[1], C[4]]]); }, () => true), G.ve(() => b, `Llévalo a ${extra.N.cubil}`, { r: 20 }), fin(110)] };
    },
    cebo() { return { n: 'Hacer de cebo', txt: 'Llama la atención de la Guardia Civil mientras los colegas descargan, y luego despístala.', pay: cobra(420, 0, prog.nivel), steps: [G.haz('Despista a la Guardia Civil', () => g.setWanted(2), () => S.wanted === 0), fin(80)] }; },
  };
  const NC = Object.keys(CURROS); let rueda = Math.floor(R() * NC.length);
  function repone() {
    for (let i = curros.length - 1; i >= 0; i--) if (dist(curros[i]) > 650) quitaCurro(curros[i]); if (curros.length >= 4 || S.mission) return;
    const q = curros.length ? ruido(g.player, 70, 340) : ruido(g.player, 35, 110); if (!q || puntos.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 45)) return;
    const k = NC[rueda++ % NC.length], m = CURROS[k](q); if (!m) return; curros.push({ tipo: 'curro', k, x: q.x, z: q.z, n: m.n, txt: m.txt, pay: m.pay, al() { quitaCurro(this); g.startMission2({ id: ID + k, hidden: 1, name: m.n, pay: m.pay, steps: m.steps }); } });
  }
  function quitaCurro(c) { const i = curros.indexOf(c); if (i >= 0) curros.splice(i, 1); }

  // ---------- qué hay y dónde ----------
  const cap = () => g.STORY[S.chap || 0];
  function junta() {
    puntos = []; if (!S.mission) { const h = g.storyMk, c = cap(); if (h && c) puntos.push({ tipo: 'historia', x: h.x, z: h.z, n: `Capítulo ${(S.chap || 0) + 1}: ${c.title}`, txt: 'Sigue la historia.', pay: c.pay ?? c.m?.pay, al: () => g.startChapter() }); for (const m of g.MISSIONS) { const k = g.markers[m.id]; if (k) puntos.push({ tipo: 'mision', id: m.id, x: k.x, z: k.z, n: m.name, txt: m.steps[0]?.txt ?? '', pay: m.pay, hecha: S.done[m.id], al: () => g.startMission2(m) }); } puntos.push(...curros); }
    const e = g.evt.cur; if (e) puntos.push({ tipo: 'suceso', x: e.x, z: e.z, n: e.E.n, txt: e.E.sub }); const f = incendio.activo; if (f && !S.mission) puntos.push({ tipo: 'suceso', x: f.c.x, z: f.c.z, n: 'Incendio en el monte', txt: 'Hidroavión, manguera o avisar al pueblo' });
    gente = []; for (const m of g.MISSIONS) if (m.side && !m.noOffer && !S.done[m.id]) { const c = g.CHARS.find((q) => q.id === m.giver); if (c?.g && !c.room && !c.hidden && !gente.some((q) => q.c === c)) gente.push({ tipo: 'gente', c, x: c.x, z: c.z, n: c.name, txt: S.known?.[m.id] ? m.name : 'Tiene algo que contarte' }); }
    const casa = sitios()[0]; radar = [...(casa ? [{ x: casa.x, z: casa.z, c: TIPOS.casa.c, r: 7 }] : []), ...gente.map((q) => ({ x: q.x, z: q.z, c: TIPOS.gente.c, r: 4 })), ...puntos.filter((q) => q.tipo === 'curro' || q.tipo === 'suceso').map((q) => ({ x: q.x, z: q.z, c: TIPOS[q.tipo].c, r: 6 })), ...(extra.radar?.() ?? [])];
  }
  function sitios() {
    const L = [], pon = (id, n, txt, tipo = 'sitio', s) => { const p = typeof id === 'string' ? P[id] : id; if (p) L.push({ id: typeof id === 'string' ? id : p.id, tipo, x: p.rp?.x ?? p.x, z: p.rp?.z ?? p.z, n, txt, s }); }, tienda = (id) => g.DOORS.find((d) => d.room === undefined && d.id === id) ?? P[id];
    if (P.mansion) pon('mansion', 'La mansión', 'Tu casa: garaje, piscinas, armas y cama', 'casa'); pon('d_casa', 'La casa vieja', 'Tu piso de antes, debajo de Hogares', 'casa');
    pon(tienda('d_piso') ?? P.d_piso ?? P.d_oficina, 'Comprar armas', 'La Oficina', 'sitio', '⌖'); pon('mecanico', 'El Chispas, mecánico', 'Arregla coches y vende uno barato', 'sitio', '⚙'); pon('d_dealer', 'Concesionario', 'Coches nuevos', 'sitio', '⚙'); pon('salud', 'Centro de Salud', 'Para curarte', 'sitio', '+'); pon('d_gym', 'Gimnasio', 'Boxeo y artes marciales', 'sitio', '✊');
    pon('costa', 'Costa de Madrid', 'Chalés y cochazos en la puerta'); pon('derrapes', 'Las Curvas', 'Concurso de derrapes'); pon('clandestino', 'La nave del Titi', 'Trucar, vender o poner papeles a un coche'); pon('cubil', extra.N.cubil, 'Quedadas, garaje y helicóptero por piezas'); pon('colector', 'Las alcantarillas', 'Entre el Mercadona y el taller, junto al bazar'); pon('rave', extra.N.rave, 'Música y baile'); pon('d_lillos', 'Lillo\'s', 'Copas y DJ'); pon('castillo', 'Castillo de la Coracera', 'Se puede entrar y subir'); pon('iglesia', 'Iglesia de San Martín', 'Sube a la torre y salta'); pon('parkour', 'La Obra', 'Parkour hasta la punta de la grúa'); pon('tiro', 'Campo de tiro', 'Dianas, récords y premios'); pon('airsoft', 'Airsoft El Polígono', 'Rojos contra azules, solo o con amigos'); pon('coto', 'Coto de caza', 'Jabalíes, ciervos y una escopeta prestada'); for (const k in P) if (/^solar_/.test(k)) pon(k, P[k].name, 'Compra, levanta plantas con la grúa y vende'); pon('lanzadera', 'La lanzadera', 'Cohete humano desde Canto el Guarro'); pon('espacio', 'Estación espacial', 'Antenas gigantes y un cohete que despega'); pon('buceo_muro', 'Buceo en el pantano', 'Con bombona, desde El Muro'); pon('pantano', 'Pantano de San Juan', 'Lanchas y playa'); pon('monasterio', 'Monasterio de Pelayos', 'De noche pasan cosas'); pon('mir1', 'Mirador', 'Sube con el jeep'); pon('tren_estacion', 'La Estación', 'El tren del Cofio'); pon('central', extra.N.central, 'Se puede entrar'); pon('base', extra.N.base, 'Aviones, y poca paciencia'); pon('escalada', 'Pared del Almodón', 'Escalada'); pon('romeria', 'Pradera de la romería', 'Paella para ocho mil'); pon('pelayos', 'Pelayos de la Presa', 'Territorio rival'); return L;
  }
  // ---------- círculos en la calle ----------
  const N = 24; let aro = null; const M4 = new T.Matrix4(), COL = new T.Color();
  function malla() {
    const p = [], c = [], ix = [], K = 36, fila = (r, y, a) => { const b = p.length / 3; for (let i = 0; i <= K; i++) { const s = i / K * Math.PI * 2; p.push(Math.cos(s) * r, y, Math.sin(s) * r); c.push(1, 1, 1, a); } return b; }, une = (a, b) => { for (let i = 0; i < K; i++) ix.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1); };
    une(fila(0, .02, .16), fila(1.5, .02, .26)); une(fila(1.5, .03, .95), fila(1.78, .03, .95)); une(fila(1.78, .02, .5), fila(1.78, 1.15, 0));
    const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G2.setAttribute('color', new T.Float32BufferAttribute(c, 4)); G2.setIndex(ix); aro = new T.InstancedMesh(G2, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), N); aro.frustumCulled = false; aro.name = 'guia'; aro.count = 0; aro.renderOrder = 3; g.scene.add(aro);
  }
  let mChapa = null; const chapa = () => { if (mChapa) return mChapa; const c = D.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = TIPOS.curro.c; x.strokeStyle = '#0b2415'; x.lineWidth = 7; x.beginPath(); x.arc(48, 48, 42, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#0b2415'; x.font = '800 60px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('€', 47, 52); const t2 = new T.CanvasTexture(c); t2.colorSpace = T.SRGBColorSpace; return mChapa = new T.SpriteMaterial({ map: t2, depthWrite: false, toneMapped: false }); };
  /** En cuesta el aro se inclina con la calle: se mide el suelo en ocho puntos del borde y se deja justo por encima. */
  const PV = new T.Vector3(), EV = new T.Vector3(), ARR = new T.Vector3(0, 1, 0), suelo = (x, z) => g.hgt(x, z) + (g.firme?.(x, z) || 0);
  function apoya(q) { const r = 1.7, a = (suelo(q.x + r, q.z) - suelo(q.x - r, q.z)) / (2 * r), b = (suelo(q.x, q.z + r) - suelo(q.x, q.z - r)) / (2 * r); let y = suelo(q.x, q.z); for (let i = 0; i < 8; i++) { const c = Math.cos(i * .785) * r, s = Math.sin(i * .785) * r; y = Math.max(y, suelo(q.x + c, q.z + s) - a * c - b * s); } q.y = y + .05; q.giro = new T.Quaternion().setFromUnitVectors(ARR, PV.set(-a, 1, -b).normalize()); }
  function pintaAros(ms) {
    if (!aro) malla(); let n = 0; const ve = !S.inside && !g.cine && !S.mission, late = 1 + Math.sin(ms / 300) * .045; for (const [q, s] of letras) if (!ve || !puntos.includes(q)) { g.scene.remove(s); letras.delete(q); }
    if (ve) for (const q of puntos) { if (n >= N || q.tipo === 'suceso') continue; const d = dist(q); if (d > 170) continue; if (!q.giro) apoya(q); aro.setMatrixAt(n, M4.compose(PV.set(q.x, q.y, q.z), q.giro, EV.set(late, 1, late))); aro.setColorAt(n, COL.set(TIPOS[q.tipo].c).multiplyScalar(q.hecha ? .6 : 1)); n++; if (q.tipo === 'curro' && !letras.has(q)) { const s = new T.Sprite(chapa()); s.scale.setScalar(.85); s.position.set(q.x, q.y + 2.6, q.z); g.scene.add(s); letras.set(q, s); } }
    aro.count = n; aro.visible = n > 0; if (n) { aro.instanceMatrix.needsUpdate = true; if (aro.instanceColor) aro.instanceColor.needsUpdate = true; }
  }
  // ---------- la lista ----------
  const PES = [['ahora', '¿Qué hago?'], ['curros', 'Trabajillos'], ['mis', 'Misiones'], ['gente', 'Gente'], ['sitios', 'Sitios']];
  function ve(q) { cierra(); $('ovMap').classList.remove('on'); g.ruta = q; g.banner(q.n.toUpperCase(), `Sigue la línea rosa · ${lejos(dist(q))}`, 2.6); g.uiSnd('click'); }
  function fila(q, bot) { const li = D.createElement('li'), T1 = TIPOS[q.tipo]; li.style.setProperty('--c', T1.c); if (q.hecha) li.className = 'fin'; li.innerHTML = '<i></i><div><b></b><span></span></div><button class="va"></button>'; li.children[0].textContent = q.s ?? T1.s; li.querySelector('b').textContent = (q.hecha ? '✓ ' : '') + q.n; li.querySelector('span').textContent = [q.x === undefined ? '' : lejos(dist(q)), q.pay ? q.pay.toLocaleString('es-ES') + ' €' : '', q.txt].filter(Boolean).join(' · '); const b = li.querySelector('button'); b.textContent = bot?.[0] ?? 'Ir'; b.onclick = bot?.[1] ?? (() => ve(q)); return li; }
  function pinta() {
    junta(); gu.innerHTML = '<header><h2>¿Qué hago?</h2><button class="ma">Mapa</button><button class="ce" aria-label="Cerrar">✕</button></header><nav></nav><ul></ul>'; gu.querySelector('.ce').onclick = cierra; gu.querySelector('.ma').onclick = () => { cierra(); g.toggleMap(); }; const nav = gu.querySelector('nav'), ul = gu.querySelector('ul'), por = (L) => L.slice().sort((a, b) => (a.hecha ? 1 : 0) - (b.hecha ? 1 : 0) || dist(a) - dist(b));
    for (const [k, n] of PES) { const b = D.createElement('button'); b.textContent = n; if (k === pes) b.className = 'es'; b.onclick = () => { pes = k; pinta(); }; nav.append(b); } const A = (...L) => ul.append(...L.filter(Boolean)), nada = (x) => { const li = D.createElement('li'); li.className = 'nada'; li.textContent = x; A(li); };
    const de = (t2) => por(puntos.filter((q) => q.tipo === t2)), S1 = sitios();
    if (S.mission) { const m = S.mission, s = m.steps[S.step]; A(fila({ tipo: 'historia', n: 'En marcha: ' + m.name, txt: s?.txt ?? '', s: '▶' }, ['Dejarla', () => { cierra(); g.endMission(false, 'La has dejado'); }])); if (pes !== 'sitios') nada('Mientras tengas una misión en marcha no salen las demás. Termínala o déjala.'); }
    if (pes === 'ahora') { A(...de('suceso').map((q) => fila(q)), ...de('historia').map((q) => fila(q)), ...de('curro').slice(0, 2).map((q) => fila(q)), ...de('mision').filter((q) => !q.hecha).slice(0, 2).map((q) => fila(q)), ...por(gente).slice(0, 1).map((q) => fila(q)), S1[0] && fila(S1[0])); if (!S.mission && cronica.on) A(fila({ tipo: 'curro', s: '★', n: cronica.rol ? 'Encargo de tu oficio' : 'Elige un oficio', txt: cronica.rol ? cronica.ROLES[cronica.rol][0] : 'DJ, mecánico, piloto, lanchero…' }, cronica.rol ? ['Empezar', () => { cierra(); cronica.encargo(); }] : ['Ver', () => { cierra(); g.openPhone(); g.phoneApp(D.querySelector('[data-app="nx-banda"]') ? 'nx-banda' : 'curro'); }])); }
    else if (pes === 'curros') { A(...de('curro').map((q) => fila(q))); if (!S.mission) nada('Van saliendo cerca de ti: busca los círculos verdes en la calle.'); }
    else if (pes === 'mis') { A(...de('historia').map((q) => fila(q)), ...de('mision').map((q) => fila(q))); }
    else if (pes === 'gente') { A(...por(gente).map((q) => fila(q))); if (!gente.length) nada('Ahora mismo nadie te busca por la calle.'); }
    else A(...S1.filter((q) => q.tipo === 'casa').map((q) => fila(q)), ...por(S1.filter((q) => q.tipo !== 'casa')).map((q) => fila(q)));
  }
  function abre(k) { if (S.inside === undefined) return; if (k) pes = k; if (D.pointerLockElement) D.exitPointerLock(); cierraOf(); ab = true; pinta(); gu.classList.add('on'); } function cierra() { ab = false; gu.classList.remove('on'); }
  const que = D.createElement('button'); que.id = 'nxQue'; que.innerHTML = '<small>¿Qué hago?</small><b></b><em></em>'; que.onclick = (e) => { e.stopPropagation(); if (!g.uiOpen()) abre(); }; $('radarw')?.append(que);
  $('mMis')?.addEventListener('click', (e) => { e.stopImmediatePropagation(); D.body.classList.remove('menuopen'); abre('mis'); }, true);
  // atajos del mapa
  const mc = D.createElement('div'); mc.id = 'nxMC'; for (const [n, f] of [['Mi casa', () => sitios()[0]], ['Misión', () => cerca('historia') ?? cerca('mision')], ['Trabajillo', () => cerca('curro')], ['Armas', () => sitios().find((q) => q.s === '⌖')], ['Mecánico', () => sitios().find((q) => q.s === '⚙')], ['Lista', null]]) { const b = D.createElement('button'); b.textContent = n; b.onclick = (e) => { e.stopPropagation(); if (!f) { $('ovMap').classList.remove('on'); return abre(); } junta(); const q = f(); if (q) ve(q); else g.hint(S.mission ? 'Termina antes lo que llevas entre manos' : 'Ahora mismo no hay ninguno cerca', 2); }; mc.append(b); } $('ovMap')?.append(mc);
  let tQ = 0, qAnt = ''; const ruta0 = () => { const h = cerca('historia'); if (h && !g.ruta) g.ruta = h; };
  /** Debajo del radar, siempre lo mismo: qué toca y a cuánto está. */
  function toca() {
    const m = S.mission, c = cap(), h = cerca('historia'); D.body.classList.toggle('nxLibre', !m); const [a, b, e] = m ? ['En marcha', m.name, 'Tócalo para verla o dejarla'] : h && c ? ['Siguiente misión', `${(S.chap || 0) + 1}. ${c.title}`, 'A ' + lejos(dist(h))] : ['¿Qué hago?', 'Mira lo que hay', '']; const k = a + b + e; if (k === qAnt) return; qAnt = k; que.children[0].textContent = a; que.children[1].textContent = b; que.children[2].textContent = e;
  }
  const cerca = (t2) => puntos.filter((q) => q.tipo === t2 && !q.hecha).sort((a, b) => dist(a) - dist(b))[0];

  return {
    on: true, ofrece, abre, cierra, contesta, ve, sitios, desc: (id) => sitios().find((q) => q.id === id)?.txt, /** Turno de reparto o de la banda, desde donde estés. */ trabaja(k) { if (S.mission || S.inside) { g.hint(S.mission ? 'Termina antes la misión' : 'Sal a la calle primero', 2); return false; } const m = CURROS[k](g.player); if (!m) { g.hint('Aquí no hay a quién repartir: acércate al pueblo', 2.6); return false; } g.startMission2({ id: ID + k, hidden: 1, name: m.n, pay: m.pay, steps: m.steps }); return true; }, curros, CURROS, get abierto() { return ab; }, get oferta() { return of1; }, get puntos() { return puntos; }, get gente() { return gente; }, get radar() { return radar; }, junta, repone,
    /** Primera partida: en vez de empezar la historia de golpe, se pregunta. */
    bienvenida() { junta(); const c = cap(); if (!c) return false; ofrece({ tipo: 'historia', n: `Capítulo 1: ${c.title}`, txt: 'Empieza la historia o date una vuelta. Lo que toca ahora sale siempre debajo del radar.', si: 'Empezar', no: 'A mi aire', seg: 20, al: () => g.startChapter(), alNo: () => { pasa.add('historia'); ruta0(); } }); return true; },
    /** Algo pasa en el pueblo: se marca y se pregunta. */
    suceso(c) { junta(); ofrece({ tipo: 'suceso', n: c.E.n, txt: `${c.E.sub} · a ${lejos(dist(c))}`, si: 'Voy', no: 'Paso', seg: 16, al: () => ve({ x: c.x, z: c.z, n: c.E.n }), alNo: () => { if (g.evt.cur === c) g.endEvent(); } }); },
    enMapa: () => [...(window.__next?.bandas?.enMapa() ?? []).map((q) => ({ zona: 1, ...q })), ...[...puntos.filter((q) => q.tipo !== 'mision'), ...gente, ...sitios().filter((q) => q.tipo === 'casa')].map((q) => ({ n: `${TIPOS[q.tipo].n}: ${q.n}`, t: TIPOS[q.tipo].n, x: q.x, z: q.z }))],
    pintaMapa(c, W2S, ve2, pill, u) {
      const M = window.__next?.mapa; if (M) { if (!M.ver || M.ver === 'zona') extra.pintaZonas?.(c, W2S, ve2, pill, u); return; }
      const pin = (q, r = 10) => { const [x, y] = W2S(q.x, q.z); if (!ve2(x, y)) return; const T1 = TIPOS[q.tipo]; c.fillStyle = T1.c; c.strokeStyle = '#000'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, r * u, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#111'; c.font = `800 ${r * 1.35 * u}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T1.s, x, y + u); c.textBaseline = 'alphabetic'; };
      extra.pintaZonas?.(c, W2S, ve2, pill, u); for (const q of gente) pin(q, 7); for (const q of puntos) if (q.tipo !== 'mision') pin(q); for (const q of sitios()) if (q.tipo === 'casa') { pin(q, 13); const [x, y] = W2S(q.x, q.z); if (ve2(x, y)) pill(c, q.n.toUpperCase(), x, y - 17 * u, '#fff', '#1b7a43', 14 * u); }
    },
    antes(dt) {
      if (S.inside && of1) cierraOf(); if (!(dt > 0)) return; const p = g.player, ms = performance.now();
      if (of1?.seg && !g.uiOpen()) { of1.t -= dt; const i = of.querySelector('i'); if (i) i.style.transform = `scaleX(${Math.max(0, of1.t / of1.seg)})`; if (of1.t <= 0) cierraOf(); } if (g.cine && of1) of.style.visibility = 'hidden'; else of.style.visibility = '';
      if ((tC -= dt) <= 0) { tC = 2.5; if (!S.inside && !g.cine && p.y < g.hgt(p.x, p.z) + 20) repone(); }
      if ((t -= dt) <= 0) {
        t = .3; junta(); for (const id in g.markers) g.markers[id].g.children[0].visible = false; // el cilindro de antes sobra: ahora hay aro
        const f = incendio.activo; if (f && f !== fuAnt && !f.mio && !S.mission) ofrece({ tipo: 'suceso', n: 'Incendio en el monte', txt: `Hay fuego a ${lejos(dist(f.c))}. Puedes ir a apagarlo.`, si: 'Voy', no: 'Que vayan otros', seg: 16, al: () => ve({ ...f.c, n: 'Incendio' }) }); fuAnt = f;
        if (S.mission) { if (of1 && !of1.seg) cierraOf(); quiet = 3; } else if ((quiet -= .3) <= 0 && !S.inside && !g.cine && S.over <= 0 && !g.uiOpen()) {
          const c = p.car, v = c ? Math.hypot(c.vx, c.vz) : 0; let q0 = null; for (const q of puntos) { if (q.tipo === 'suceso') continue; const d = dist(q), k = q.id ?? q.tipo + (q.k ?? ''); if (d > 11) pasa.delete(k); else if (alPie(d, !!c, v) && !pasa.has(k) && !(p.y > g.hgt(q.x, q.z) + 3)) q0 = q; if (of1?.q === q.n && d > 12) cierraOf(); }
          if (q0 && !of1) { const k = q0.id ?? q0.tipo + (q0.k ?? ''); ofrece({ ...q0, q: q0.n, al: () => q0.al(), alNo: () => pasa.add(k) }); }
        }
      }
      pintaAros(ms); if ((tQ -= dt) <= 0) { tQ = .5; toca(); }
    },
  };
}
