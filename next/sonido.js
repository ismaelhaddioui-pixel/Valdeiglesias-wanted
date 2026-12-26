// El pueblo suena: golondrinas y gente de día, grillos de noche, terrazas, fuente, campanadas a las horas, perros, pasos según
// el suelo, coches que pasan de un lado a otro, motores con marchas (motor.js) y armas (disparos.js). Todo son grabaciones CC0
// (ver CREDITOS.md) y sale por el mismo volumen que el resto del juego (botón Sonido).
import { limita } from './fisica.js';
import { creaDisparos } from './disparos.js';
import { MOTORES, creaMotor, explosiones, motorDe } from './motor.js';
const DIR = 'next/sonido/';
const CORTOS = ['pasos', 'arranca', 'latido', 'rodar', 'campana', 'perro1', 'perro2', 'perro3', 'aleteo', 'moto', 'gallo'], AMBIENTE = ['golondrinas', 'gente', 'campo', 'viento', 'grillos', 'chicharras', 'terraza', 'fuente', 'ninos'];
/** Golpes del coche en una sola pista: [segundo, duración, 1 si se repite]. */
export const GOLPES = {choque1: [0.0, 2.0], choque2: [2.09, 1.9], choque3: [4.08, 0.95], golpe1: [5.12, 0.55], golpe2: [5.76, 0.5], golpe3: [6.35, 0.45], petardo1: [6.89, 0.16], petardo2: [7.14, 0.16], petardo3: [7.39, 0.16], petardo4: [7.64, 0.16], soplido: [7.89, 0.75], chirrido: [8.83, 3.2, 1]};
export const MARCHAS = [.17, .31, .47, .65, .84, 1.08];

/** Marcha y revoluciones: `e` guarda { m: marcha, r: rpm, corte }. Cambia arriba a 5.900 y abajo a 2.300, sin dudar entre dos. */
export function caja(e, v, max, gas, dt) {
  const de = (m) => 900 + v / (MARCHAS[m] * max) * 5300; e.m ??= 0; e.corte = Math.max(0, (e.corte ?? 0) - dt);
  if (e.corte === 0) { if (de(e.m) > (gas > .1 ? 5900 : 4300) && e.m < MARCHAS.length - 1) { e.m++; e.corte = .2; e.sube = true; } else if (e.m > 0 && de(e.m) < 2300) { e.m--; e.corte = .12; } }
  const meta = limita(v < 1.5 && gas > .1 ? 1500 + gas * 1300 : de(e.m), 850, 6600); e.r = (e.r ?? 900) + (meta - (e.r ?? 900)) * (1 - Math.exp(-(e.corte > 0 ? 16 : 11) * dt)); return e.r;
}

export function creaSonido(g, op) {
  const B = {}, L = {}, PIDE = {}, musica = new Audio(); musica.preload = 'none'; let carga = 0, DI = null, A = null, bus = null, busM = null, cuerpo = null, fase = 0, cam = null, ultPaso = 0, hora = -1, tocan = 0, tTan = 0, tPerro = 18, tMoto = 30, tMus = 8, cual = 0, gas0 = 0, tem = 0, MT = null, TR = [], tCho = 0, der = null, ctxCoche = {}, coche = null, apagada = false, vm = 0, hum = null, petardos = 0, trafico = [], tT = 0;
  const lee = (n) => fetch(DIR + n + '.mp3').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, ko) => A.decodeAudioData(b, ok, ko))).then((b) => { B[n] = b; }).catch((e) => console.warn('Next, sonido no disponible', n, e.message));
  const pan = () => (A.createStereoPanner ? A.createStereoPanner() : null);
  /** Bucle sin el silencio que añade el mp3 al principio y al final. */
  function bucle(k, n, conPan, filtro) {
    if (L[k]) return L[k]; const b = B[n]; if (!b) return null; const s = A.createBufferSource(), v = A.createGain(), p = conPan ? pan() : null, d = b.getChannelData(0); let i = 0, j = d.length - 1; while (i < 4000 && Math.abs(d[i]) < 2e-4) i++; while (j > d.length - 4000 && Math.abs(d[j]) < 2e-4) j--;
    s.buffer = b; s.loop = true; s.loopStart = i / b.sampleRate; s.loopEnd = j / b.sampleRate; v.gain.value = 0; let f = null; if (filtro) { f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; f.Q.value = .6; s.connect(f); f.connect(v); } else s.connect(v);
    if (p) { v.connect(p); p.connect(bus); } else v.connect(bus); s.start(0, s.loopStart + Math.random() * (s.loopEnd - s.loopStart)); return L[k] = { s, v, p, f, g: 0 };
  }
  const pon = (k, n, vol, tasa, lado, corte) => { if (!Number.isFinite(vol + (tasa ?? 0) + (lado ?? 0))) return; if (vol < .002 && !L[k]) return; const l = bucle(k, n, lado !== undefined, corte); if (!l) return; const t = A.currentTime; if (Math.abs(l.g - vol) > .001) { l.g = vol; l.v.gain.setTargetAtTime(vol, t, .09); } if (tasa && l.g > .001) l.s.playbackRate.setTargetAtTime(tasa, t, .04); if (l.p && lado !== undefined) l.p.pan.setTargetAtTime(lado, t, .06); if (l.f && corte) l.f.frequency.setTargetAtTime(corte, t, .05); };
  const dir = (x, z) => { const e = cam.matrixWorld.elements, dx = x - e[12], dz = z - e[14], d = Math.hypot(dx, dz) || 1; return limita((dx * e[0] + dz * e[2]) / d * .85, -.85, .85) * Math.min(1, d / 4); };
  function toca(n, vol, tasa = 1, x, z, de = 0, dura) {
    if (!A || !B[n] || vol < .004) return; const s = A.createBufferSource(), v = A.createGain(), p = x === undefined ? null : pan(); s.buffer = B[n]; s.playbackRate.value = tasa; v.gain.value = vol; s.connect(v); if (p) { p.pan.value = dir(x, z); v.connect(p); p.connect(bus); } else v.connect(bus); if (dura) s.start(0, de, dura); else s.start(0, de); s.onended = () => { v.disconnect(); p?.disconnect(); };
  }
  const en = (n, x, z, vol, alcance, tasa) => { const d = Math.hypot(x - g.player.x, z - g.player.z); if (d < alcance) toca(n, vol * (1 - d / alcance) ** 1.6, tasa, x, z); };
  function soplo(dur, vol, de, a, q = .8) { // aire: descarga del turbo, ráfagas
    if (!A) return; if (!hum) { hum = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = hum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const s = A.createBufferSource(), f = A.createBiquadFilter(), v = A.createGain(), t = A.currentTime; s.buffer = hum; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(a, t + dur); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(v); v.connect(bus); s.start(); s.stop(t + dur); s.onended = () => v.disconnect();
  }
  const tono1 = (f, v, en, dur, tipo = 'sine') => { const o = A.createOscillator(), q = A.createGain(), t = A.currentTime + en; o.type = tipo; o.frequency.value = f; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + .004); q.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(q); q.connect(bus); o.start(t); o.stop(t + dur + .02); };
  /** El motor va por su propio canal. En un móvil el altavoz no da graves: se quitan los que no caben, que solo comen volumen, y se levantan los medios. */
  function motorBus() {
    busM = A.createGain(); busM.gain.value = op.recorta ? 3.2 : 2.6; const gr = A.createBiquadFilter(), me = A.createBiquadFilter(), co = A.createDynamicsCompressor(), sal = A.createGain(); if (op.recorta) { gr.type = 'highpass'; gr.frequency.value = 70; gr.Q.value = .7; } else { gr.type = 'lowshelf'; gr.frequency.value = 110; gr.gain.value = 3.5; } me.type = 'peaking'; me.frequency.value = op.recorta ? 850 : 380; me.Q.value = .7; me.gain.value = op.recorta ? 5 : 1.5;
    co.threshold.value = -15; co.ratio.value = 3; co.attack.value = .015; co.release.value = .16; sal.gain.value = 1; busM.connect(gr); gr.connect(me); me.connect(co); co.connect(sal); sal.connect(g.master); cuerpo = { gr, sal, busM };
  }
  /** Grabación de un motor: se baja la primera vez que hace falta (unos 80 KB) y se queda. */
  const motorListo = (t) => { const n = 'm-' + t; if (!B[n] && !PIDE[n]) { PIDE[n] = 1; lee(n); } return B[n] ?? null; };
  /** Un golpe de la pista del coche. Se busca el ataque de verdad: cada navegador mete su propio silencio al principio del mp3. */
  let salto = null; function golpea(n, vol, tasa = 1, x, z) { const b = B['g-coche'], q = GOLPES[n]; if (!b || !(vol > .004)) return; if (salto === null) { const d = b.getChannelData(0); let i = 0; while (i < 6000 && Math.abs(d[i]) < .02) i++; salto = i < 6000 ? i / b.sampleRate : 0; } toca('g-coche', vol, tasa, x, z, q[0] + salto, q[1]); }
  function empieza() {
    A = g.AC; if (!A) return; bus = A.createGain(); bus.gain.value = 2.3; const co = A.createDynamicsCompressor(); co.threshold.value = -14; co.ratio.value = 6; co.attack.value = .004; co.release.value = .18; bus.connect(co); co.connect(g.master); motorBus(); DI = creaDisparos(A, g.master, { recorta: op.recorta, agacha: (k) => { const t = A.currentTime; for (const [n, v] of [[bus, 2.3], [cuerpo.busM, op.recorta ? 3.2 : 2.6]]) { n.gain.setTargetAtTime(v * (1 - k), t, .004); n.gain.setTargetAtTime(v, t + .09, .12); } } }); lee('g-armas').then(() => B['g-armas'] && DI.pon(B['g-armas'])); // que se oiga en el altavoz de un móvil sin saturar
    Promise.all([...CORTOS, 'g-coche', 'm-coche'].map(lee)).then(() => { fase = 2; const e = g.SND.loops.engine; if (e) e.g.disconnect(); return AMBIENTE.reduce((p, n) => p.then(() => lee(n)), Promise.resolve()); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { A.suspend(); musica.pause(); } else A.resume(); });
  }
  /** Ruedas: chirrían en asfalto cuando el coche va de lado o clava los frenos. */
  function patina(c, dt, son, tie) {
    const viejo = g.SND.loops.skid; if (viejo && !viejo.nx) { viejo.nx = 1; viejo.g.disconnect(); } if (!c || c.agua || c.aire || c.tren || c.bike === 'scooter') { der?.v.gain.setTargetAtTime(0, A.currentTime, .08); return; }
    const v = Math.abs(c.fw || 0), lat = Math.abs(c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw)), clava = g.inp.y < 0 && v > 9 ? .35 : 0, k = v + lat < 3 || tie || S0().rain ? 0 : limita(Math.max((lat - 1.8) / 5.5, clava * limita(v / 20, 0, 1)), 0, 1), b = B['g-coche']; if (!der) { if (!b || k < .05) return; const [t, d] = GOLPES.chirrido, s = A.createBufferSource(), q = A.createGain(); s.buffer = b; s.loop = true; s.loopStart = t; s.loopEnd = t + d; q.gain.value = 0; s.connect(q); q.connect(bus); s.start(0, t); der = { s, v: q }; }
    der.v.gain.setTargetAtTime(k * .42 * son, A.currentTime, k ? .05 : .09); der.s.playbackRate.setTargetAtTime(.86 + .16 * limita(v / 30, 0, 1) + .08 * k, A.currentTime, .06);
  }
  const S0 = () => g.S;
  const suelo = (x, z) => { const h = g.roadHitEx(x, z, 2); if (h) return 0; const P = g.POI, d = Math.min(...[P.castillo, P.iglesia, P.ayto].map((p) => Math.hypot(p.x - x, p.z - z))); return d < 42 ? 0 : (Math.floor(x / 22) + Math.floor(z / 22)) % 3 === 0 ? 2 : 1; }; // calle o plaza; si no, hierba o tierra
  return {
    get n() { return { cargados: Object.keys(B).length, bucles: Object.fromEntries(Object.entries(L).map(([k, l]) => [k, +l.g.toFixed(3)])), motor: MT?.tipo, voces: (MT?.suena ?? 0) + TR.reduce((a, m) => a + (m?.suena ?? 0), 0), rpm: Math.round(ctxCoche.r || 0), marcha: (ctxCoche.m ?? 0) + 1, hora, musica: !musica.paused }; },
    en,
    // --- lo del robo ---
    get canal() { return cuerpo; },
    cristal(x, z) { const d = Math.hypot(x - g.player.x, z - g.player.z), v = op.sonido === false ? 0 : Math.max(0, 1 - d / 60); if (!A || !v) return; soplo(.09, .5 * v, 900, 300, .5); soplo(.5, .5 * v, 5200, 7600, 3); for (let i = 0; i < 9; i++) tono1(2600 + Math.random() * 4200, .05 * v, .05 + Math.random() * .4, .16); },
    chispa(v) { if (A && op.sonido !== false) soplo(.06, v, 5200, 3000, 1.4); },
arranque() { if (A && op.sonido !== false) toca('arranca', .9); },
    latido(k) { if (A && op.sonido !== false) toca('latido', .25 + .55 * limita(k, 0, 1)); },
    /** Un tiro o una explosión: k es el arma; x, z, desde dónde (sin nada, lo haces tú). Devuelve si ha sonado. */
    disparo(k, x, z) { if (!DI?.listo || !cam) return false; if (op.sonido === false || g.S.snd === false) return true; const d = x === undefined ? 0 : Math.hypot(x - g.player.x, z - g.player.z); return DI.suena(k, d, x === undefined || d < 1.5 ? 0 : dir(x, z), !!g.S.inside); },
    /** Ruido suelto de la pista de armas: sacar, seco, impacto, rebote… */
    arma(n, vol = .5, tasa = 1, x, z) { if (!DI?.listo || op.sonido === false) return; const d = x === undefined ? 0 : Math.hypot(x - g.player.x, z - g.player.z); if (d < 70) DI.pica(n, vol * Math.max(0, 1 - d / 70) ** 1.4, tasa, { lado: x === undefined ? 0 : dir(x, z), en: d / 340 }); },
    /** Choque: v son los m/s que se pierden de golpe. Devuelve si lo ha hecho sonar (si no, ya lo hace el juego). */
    choque(v, x, z) { if (!A || !B['g-coche'] || op.sonido === false) return false; const t = A.currentTime; if (t - tCho < (v > 9 ? .16 : .3)) return true; tCho = t; const k = limita((v - 3) / 16, .12, 1), R = Math.random; golpea('golpe' + (1 + R() * 3 | 0), .35 + .5 * k, .8 + R() * .3, x, z); if (v > 7.5) golpea('choque' + (v > 14 ? 1 + (R() * 2 | 0) : 2 + (R() * 2 | 0)), .2 + .65 * k, .9 + R() * .2, x, z); return true; },
    golpe() { if (A && op.sonido !== false) toca('pasos', .5, .8, undefined, undefined, .02, .28); },
    antes(dt, camara, noche, vida, taller) {
      cam = camara; const p = g.player, S = g.S, pc = p.car, dentro = !!S.inside, cine = !!g.cine; if (!fase) { if (!g.AC || !g.SND.ok) return; fase = 1; empieza(); } if (fase < 2) return;
      if (dt <= 0) { for (const k in L) pon(k, k, 0); MT?.pon('coche', 30, 0, 800); for (const m of TR) m?.pon('coche', 30, 0, 800); patina(null); musica.volume = 0; return; }
      const son = op.sonido === false ? 0 : 1, P = g.POI, dc = Math.hypot(p.x - (P.castillo.x + P.iglesia.x) / 2, p.z - (P.castillo.z + P.iglesia.z) / 2), centro = Math.exp(-((dc / 420) ** 2)), pueblo = Math.exp(-((dc / 950) ** 2)), dia = 1 - noche, fuera = (dentro ? .12 : 1) * (pc ? .2 : 1) * (cine ? .6 : 1) * son, lluvia = S.rain ? .25 : 1, h = g.hora;
      // --- ambiente ---
      const M = tT <= 0; if ((tT -= dt) <= 0) {
        tT = .12;
        pon('golondrinas', 'golondrinas', .5 * dia * pueblo * fuera * lluvia * (h > 7 && h < 21 ? 1 : .3)); pon('gente', 'gente', .42 * centro * fuera * lluvia * (dia * .85 + .15)); pon('campo', 'campo', .5 * dia * (1 - centro) * fuera * lluvia);
        pon('chicharras', 'chicharras', .22 * (1 - pueblo * .9) * (h > 11 && h < 19 ? 1 : 0) * fuera * lluvia); pon('grillos', 'grillos', .2 * noche * (1 - centro * .65) * fuera * lluvia); pon('viento', 'viento', (.16 + .3 * (1 - pueblo) + (S.rain ? .15 : 0) + limita((p.y - g.hgt(p.x, p.z)) / 30, 0, .5)) * fuera);
        const te = vida?.terraza(p.x, p.z), dT = te ? Math.hypot(te.x - p.x, te.z - p.z) : 99; pon('terraza', 'terraza', dentro ? 0 : .75 * Math.max(0, 1 - dT / 34) ** 1.6 * fuera * (h > 9 || h < 1 ? 1 : .1) * lluvia, 1, te ? dir(te.x, te.z) : 0);
        const fx = (P.ayto.x + P.iglesia.x) / 2, fz = (P.ayto.z + P.iglesia.z) / 2, F = [[fx, fz], P.duena && [P.duena.x, P.duena.z]].filter(Boolean).map(([x, z]) => [Math.hypot(x - p.x, z - p.z), x, z]).sort((a, b) => a[0] - b[0])[0]; pon('fuente', 'fuente', dentro ? 0 : .6 * Math.max(0, 1 - F[0] / 26) ** 1.8 * fuera, 1, dir(F[1], F[2]));
        const pq = Object.values(P).filter((q) => q && (q.kind === 'park' || q.kind === 'school')).map((q) => [Math.hypot(q.x - p.x, q.z - p.z), q]).sort((a, b) => a[0] - b[0])[0]; pon('ninos', 'ninos', pq && !dentro && h > 10 && h < 21 ? .5 * Math.max(0, 1 - pq[0] / 60) ** 1.5 * fuera * lluvia : 0, 1, pq ? dir(pq[1].x, pq[1].z) : 0);
      }
      // --- lo que ocurre de vez en cuando ---
      if ((tPerro -= dt) < 0 && son) { tPerro = 22 + Math.random() * 50; const a = Math.random() * 6.28, d = 25 + Math.random() * 45; if (!dentro) en('perro' + (1 + Math.floor(Math.random() * 3)), p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, .5 * fuera, 90, .9 + Math.random() * .25); }
      if ((tMoto -= dt) < 0) { tMoto = 45 + Math.random() * 90; if (!dentro && pueblo > .5 && h > 7) { const a = Math.random() * 6.28; en('moto', p.x + Math.cos(a) * 40, p.z + Math.sin(a) * 40, .5 * fuera, 90, .92 + Math.random() * .2); } }
      const H = Math.floor(h); if (H !== hora) { if (hora >= 0) { tocan = H % 12 || 12; tTan = .5; if (H === 7) en('gallo', p.x + 40, p.z + 20, .4 * fuera, 90); } hora = H; } // la iglesia da las horas
      if (tocan > 0 && (tTan -= dt) < 0) { tTan = 1.9; tocan--; const d = Math.hypot(P.iglesia.x - p.x, P.iglesia.z - p.z); toca('campana', .8 * son * fuera * Math.max(0, 1 - d / 1100) ** 2, 1, P.iglesia.x, P.iglesia.z); }
      // --- pasos ---
      const w = p.g.userData.walk; if (!pc && w && w.amp > .05 && son && !(p.dz > .2)) { const k = Math.floor(w.ph / Math.PI); if (k !== ultPaso) { ultPaso = k; const v = Math.hypot(p.vx || 0, p.vz || 0), corre = g.inp.run, s = dentro ? 0 : suelo(p.x, p.z); toca('pasos', (corre ? .34 : .2) * (s ? .8 : 1) * (v > 5 ? 1.1 : 1), .92 + Math.random() * .16, undefined, undefined, (s * 5 + Math.floor(Math.random() * 5)) * .3 + .02, .28); } }
      // --- tu coche ---
      if (pc && !dentro) {
        if (coche !== pc) { coche = pc; ctxCoche = { voz: null }; }
        MT ??= creaMotor(A, motorListo, busM); const mt0 = motorDe(pc), mt = mt0 && !motorListo(mt0) ? 'coche' : mt0, mm = taller?.nx?.(pc), v = Math.abs(pc.fw || 0), gas = g.inp.y > 0 ? g.inp.y : 0, r = caja(ctxCoche, v, Math.max(16, pc.max || 30), gas, dt), turbo = !!MOTORES[mt]?.turbo || mm?.turbo > 0, vivo = pc.hp > 0 && mt ? son : 0, q = limita((r - 1000) / 3500, 0, 1), corta = ctxCoche.corte > 0;
        const fuerte = 1 + (mm?.esc ? .14 + .05 * mm.esc : 0) + .2 * (mm?.libre ?? 0); cuerpo.sal.gain.setTargetAtTime(Math.min(1.6, fuerte), A.currentTime, .2);
        // la grabación sigue al régimen; pisar abre el sonido y soltar lo cierra, como cuando el motor empuja o retiene
        tem += (Math.random() - .5) * dt * .35; tem *= Math.exp(-dt * 3); carga += ((corta ? .1 : gas) - carga) * (1 - Math.exp(-dt * (corta ? 30 : gas > carga ? 14 : 8)));
        if (mt) MT.pon(mt, explosiones(mt, r) * (1 + tem) * (pc.isTruck ? .8 : 1), (.3 + .22 * q) * (.5 + .5 * carga) * vivo, 650 + r * .35 + carga * (2600 + r * 1.3) * (mm?.libre ? 1.5 : 1)); else MT.pon('coche', 30, 0, 800);
        if (mt && (MOTORES[mt].petardea || mm?.libre || mm?.esc > 1) && gas0 > .6 && gas < .1 && r > 3800) petardos = 2 + Math.random() * 3 + 3 * (mm?.libre ?? 0) | 0; if (petardos > 0 && Math.random() < dt * 12) { petardos--; golpea('petardo' + (1 + Math.random() * 4 | 0), (.5 + Math.random() * .4) * vivo, .8 + Math.random() * .35); }
        const tie = window.__next?.campo?.suelo.brinca ?? 0; pon('rodar', 'rodar', (tie ? .3 + .5 * tie : .55) * limita(v / (tie ? 14 : 32), 0, 1) ** 1.4 * son, (tie ? .5 : .75) + v / 55); if (tie && v > 5 && Math.random() < dt * v * .35 * tie) soplo(.04, .2 * son * Math.random(), 900 + Math.random() * 1600, 500, 1.2); // piedras contra los bajos
         if (ctxCoche.sube) { ctxCoche.sube = false; if (turbo && gas > .3) golpea('soplido', .16 * son, 1.35); if (mt && MOTORES[mt].petardea && gas > .8 && r > 4200 && Math.random() < .6) golpea('petardo2', .4 * vivo, .85); }
        if (turbo && gas0 > .5 && gas < .1 && r > 3200) golpea('soplido', .3 * son, 1 + Math.random() * .12); gas0 = gas; patina(pc, dt, son, tie); const ni = taller?.chorro ?? 0; if (ni > .2 && Math.random() < dt * 14) soplo(.16, .2 * ni * son, 2600, 3400, .5);
      } else { coche = null; MT?.pon('coche', 30, 0, 800); patina(null, dt, 0, 0); if (L.rodar?.g) pon('rodar', 'rodar', 0); }
      // --- los tres coches más cercanos que se mueven ---
      if (M) trafico = dentro ? [] : g.cars.filter((c) => c !== pc && c.mode !== 'parked' && !c.burnt).map((c) => [Math.hypot(c.x - p.x, c.z - p.z), c]).filter((q) => q[0] < 48).sort((a, b) => a[0] - b[0]).slice(0, 3);
      for (let i = 0; i < 3; i++) {
        const q = trafico[i], m = TR[i]; if (!q) { m?.pon('coche', 30, 0, 800); continue; } const c = q[1], d = Math.hypot(c.x - p.x, c.z - p.z), v = Math.hypot(c.vx, c.vz), ac = (c.vx * (p.x - c.x) + c.vz * (p.z - c.z)) / (d || 1), t0 = motorDe(c) ?? 'coche', t = op.directo && t0 !== 'diesel' && !B['m-' + t0] || !motorListo(t0) ? 'coche' : t0;
        c.nxCj ??= {}; const r = caja(c.nxCj, v, Math.max(18, (c.max || 34) * .8), v > (c.nxV ?? 0) - .02 ? .6 : 0, dt); c.nxV = v; // llega con su motor, sus marchas y el tono que cambia al pasar de largo
        (TR[i] ??= creaMotor(A, motorListo, bus)).pon(t, explosiones(t, r) * (1 + limita(ac, -30, 30) / 200), .5 * Math.max(0, 1 - d / 52) ** 1.7 * (.55 + v / 22) * (pc ? .6 : 1) * (c.mods?.nx?.esc ? 1.35 : 1) * son, 6500 / (1 + d / 9), dir(c.x, c.z));
      }
      // --- música ---
      if (pc && coche && !pc.bike && op.radio !== false && !cine && coche.nxRadio === undefined) { coche.nxRadio = 1; if (!g.radioI && !apagada) g.setRadio(1); else if (g.radioI) apagada = false; }
      if (pc && coche?.nxRadio === 1) { if (g.radioI) coche.nxRadio = 2; } else if (pc && coche?.nxRadio === 2 && !g.radioI) { apagada = true; coche.nxRadio = 3; } // si la apagas tú, no vuelve sola
      const suena = op.musica !== false && !pc && !dentro && !cine && !S.wanted && S.snd && !(vida && vida.ruidoso); vm += ((suena ? 1 : 0) - vm) * (1 - Math.exp(-dt * (suena ? .5 : 1.4))); musica.volume = limita(vm * .36, 0, 1);
      if (musica.paused || musica.ended) { if (suena && (tMus -= dt) < 0) { cual = 1 - cual; musica.src = DIR + 'paseo' + (cual + 1) + '.mp3'; tMus = 50 + Math.random() * 60; musica.play().catch(() => { tMus = 20; }); } } else if (vm < .01) musica.pause();
    },
  };
}
