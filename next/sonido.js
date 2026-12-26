// El pueblo suena: golondrinas y gente de día, grillos de noche, terrazas, fuente, campanadas a las horas, perros, pasos según
// el suelo, coches que pasan de un lado a otro y un motor con marchas. Grabaciones CC0 (ver CREDITOS.md); el motor en carga
// está calculado para este proyecto en los deportivos; debajo suena siempre un motor de verdad. Todo sale por el mismo volumen que el resto del juego (botón Sonido).
import { limita } from './fisica.js';
import { MOTORES, bucleMotor, motorDe, paraMovil } from './motor.js';
const DIR = 'next/sonido/';
const CORTOS = ['pasos', 'coche1', 'coche2', 'coche3', 'coche4', 'diesel1', 'arranca', 'latido', 'rodar', 'campana', 'perro1', 'perro2', 'perro3', 'aleteo', 'moto', 'gallo'], AMBIENTE = ['golondrinas', 'gente', 'campo', 'viento', 'grillos', 'chicharras', 'terraza', 'fuente', 'ninos'];
export const MARCHAS = [.17, .31, .47, .65, .84, 1.08];

/** Marcha y revoluciones: `e` guarda { m: marcha, r: rpm, corte }. Cambia arriba a 5.900 y abajo a 2.300, sin dudar entre dos. */
export function caja(e, v, max, gas, dt) {
  const de = (m) => 900 + v / (MARCHAS[m] * max) * 5300; e.m ??= 0; e.corte = Math.max(0, (e.corte ?? 0) - dt);
  if (e.corte === 0) { if (de(e.m) > (gas > .1 ? 5900 : 4300) && e.m < MARCHAS.length - 1) { e.m++; e.corte = .2; e.sube = true; } else if (e.m > 0 && de(e.m) < 2300) { e.m--; e.corte = .12; } }
  const meta = limita(v < 1.5 && gas > .1 ? 1500 + gas * 1300 : de(e.m), 850, 6600); e.r = (e.r ?? 900) + (meta - (e.r ?? 900)) * (1 - Math.exp(-(e.corte > 0 ? 16 : 11) * dt)); return e.r;
}

/** Motor grabado a cuatro regímenes: [sonido, explosiones por segundo a las que se grabó]. */
export const REGIMEN = [['coche1', 35], ['coche2', 46], ['coche3', 68], ['coche4', 88]];
/** Explosiones por segundo a estas revoluciones, y cuánto suena cada grabación: solo dos a la vez, con la misma energía en total. */
export const explosiones = (rpm) => 30 + (limita(rpm, 850, 6600) - 900) / 5700 * 92;
export function mezcla(f) { const n = REGIMEN.length; let i = 0; while (i < n - 2 && f > REGIMEN[i + 1][1]) i++; const u = limita(Math.log(f / REGIMEN[i][1]) / Math.log(REGIMEN[i + 1][1] / REGIMEN[i][1]), 0, 1); return REGIMEN.map((_, k) => k === i ? Math.cos(u * Math.PI / 2) : k === i + 1 ? Math.sin(u * Math.PI / 2) : 0); }

export function creaSonido(g, op) {
  const B = {}, L = {}, VOZ = {}, musica = new Audio(); musica.preload = 'none'; let A = null, bus = null, busM = null, cuerpo = null, fase = 0, cam = null, ultPaso = 0, hora = -1, tocan = 0, tTan = 0, tPerro = 18, tMoto = 30, tMus = 8, cual = 0, gas0 = 0, tem = 0, ctxCoche = {}, coche = null, apagada = false, vm = 0, hum = null, petardos = 0, trafico = [], tT = 0;
  const lee = (n) => fetch(DIR + n + '.mp3').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, ko) => A.decodeAudioData(b, ok, ko))).then((b) => { B[n] = b; }).catch((e) => console.warn('Next, sonido no disponible', n, e.message));
  const pan = () => (A.createStereoPanner ? A.createStereoPanner() : null);
  /** Bucle sin el silencio que añade el mp3 al principio y al final. */
  const DEL_MOTOR = /^(m[RC]|g[0-3d])$/;
  function bucle(k, n, conPan, filtro) {
    if (L[k]) return L[k]; const b = B[n]; if (!b) return null; const s = A.createBufferSource(), v = A.createGain(), p = conPan ? pan() : null, d = b.getChannelData(0); let i = 0, j = d.length - 1; while (i < 4000 && Math.abs(d[i]) < 2e-4) i++; while (j > d.length - 4000 && Math.abs(d[j]) < 2e-4) j--;
    s.buffer = b; s.loop = true; s.loopStart = i / b.sampleRate; s.loopEnd = j / b.sampleRate; v.gain.value = 0; let f = null; if (filtro) { f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; f.Q.value = .6; s.connect(f); f.connect(v); } else s.connect(v);
    if (p) { v.connect(p); p.connect(bus); } else v.connect(DEL_MOTOR.test(k) ? busM : bus); s.start(0, s.loopStart + Math.random() * (s.loopEnd - s.loopStart)); return L[k] = { s, v, p, f, g: 0 };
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
  /** Calcula una vez los dos bucles de un motor: al ralentí y a plena carga. */
  function prepara(t) { const a = 'm-' + t; if (!B[a]) for (const [n, rpm, c] of [[a, 1100, .15], [a + '-c', 3400, 1]]) { const o = bucleMotor(t, rpm, c), d = op.recorta ? paraMovil(o) : o, b = B[n] = A.createBuffer(1, d.length, 32000); b.copyToChannel ? b.copyToChannel(d, 0) : b.getChannelData(0).set(d); } return VOZ[t] ??= [a, 1100, a + '-c', 3400, 1]; }
  const tono1 = (f, v, en, dur, tipo = 'sine') => { const o = A.createOscillator(), q = A.createGain(), t = A.currentTime + en; o.type = tipo; o.frequency.value = f; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v, t + .004); q.gain.exponentialRampToValueAtTime(.0005, t + dur); o.connect(q); q.connect(bus); o.start(t); o.stop(t + dur + .02); };
  /** El motor va por su propio canal: graves arriba, un poco de saturación (saca armónicos que sí caben en el altavoz de un móvil) y compresor suave. */
  function motorBus() {
    busM = A.createGain(); busM.gain.value = 2.6; const gr = A.createBiquadFilter(), me = A.createBiquadFilter(), sa = A.createWaveShaper(), co = A.createDynamicsCompressor(), sal = A.createGain(); gr.type = 'lowshelf'; gr.frequency.value = 130; gr.gain.value = 7; me.type = 'peaking'; me.frequency.value = 420; me.Q.value = .8; me.gain.value = 4;
    const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.2 + .12) / Math.tanh(2.32); } sa.curve = c; sa.oversample = op.directo ? 'none' : '2x'; co.threshold.value = -12; co.ratio.value = 3; co.attack.value = .012; co.release.value = .2; sal.gain.value = 1.15; busM.connect(gr); gr.connect(me); me.connect(sa); sa.connect(co); co.connect(sal); sal.connect(g.master); cuerpo = { gr, sal, busM };
  }
  function empieza() {
    A = g.AC; if (!A) return; bus = A.createGain(); bus.gain.value = 2.3; const co = A.createDynamicsCompressor(); co.threshold.value = -14; co.ratio.value = 6; co.attack.value = .004; co.release.value = .18; bus.connect(co); co.connect(g.master); motorBus(); // que se oiga en el altavoz de un móvil sin saturar
    Promise.all(CORTOS.map(lee)).then(() => { fase = 2; const e = g.SND.loops.engine; if (e) e.g.disconnect(); return AMBIENTE.reduce((p, n) => p.then(() => lee(n)), Promise.resolve()); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { A.suspend(); musica.pause(); } else A.resume(); });
  }
  const suelo = (x, z) => { const h = g.roadHitEx(x, z, 2); if (h) return 0; const P = g.POI, d = Math.min(...[P.castillo, P.iglesia, P.ayto].map((p) => Math.hypot(p.x - x, p.z - z))); return d < 42 ? 0 : (Math.floor(x / 22) + Math.floor(z / 22)) % 3 === 0 ? 2 : 1; }; // calle o plaza; si no, hierba o tierra
  return {
    get n() { return { cargados: Object.keys(B).length, bucles: Object.fromEntries(Object.entries(L).map(([k, l]) => [k, +l.g.toFixed(3)])), rpm: Math.round(ctxCoche.r || 0), marcha: (ctxCoche.m ?? 0) + 1, hora, musica: !musica.paused }; },
    en,
    // --- lo del robo ---
    get canal() { return cuerpo; },
    cristal(x, z) { const d = Math.hypot(x - g.player.x, z - g.player.z), v = op.sonido === false ? 0 : Math.max(0, 1 - d / 60); if (!A || !v) return; soplo(.09, .5 * v, 900, 300, .5); soplo(.5, .5 * v, 5200, 7600, 3); for (let i = 0; i < 9; i++) tono1(2600 + Math.random() * 4200, .05 * v, .05 + Math.random() * .4, .16); },
    chispa(v) { if (A && op.sonido !== false) soplo(.06, v, 5200, 3000, 1.4); },
arranque() { if (A && op.sonido !== false) toca('arranca', .9); },
    latido(k) { if (A && op.sonido !== false) toca('latido', .25 + .55 * limita(k, 0, 1)); },
    golpe() { if (A && op.sonido !== false) toca('pasos', .5, .8, undefined, undefined, .02, .28); },
    antes(dt, camara, noche, vida, taller) {
      cam = camara; const p = g.player, S = g.S, pc = p.car, dentro = !!S.inside, cine = !!g.cine; if (!fase) { if (!g.AC || !g.SND.ok) return; fase = 1; empieza(); } if (fase < 2) return;
      if (dt <= 0) { for (const k in L) pon(k, k, 0); musica.volume = 0; return; }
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
        const mt = motorDe(pc), raro = !!(pc.agua || pc.aire || pc.tren), voz = mt ? prepara(mt) : ['', 1, '', 1, 1];
        if (ctxCoche.voz !== voz[0]) { ctxCoche.voz = voz[0]; for (const k of ['mR', 'mC']) if (L[k]) { L[k].v.gain.setTargetAtTime(0, A.currentTime, .05); L[k].s.stop(A.currentTime + .4); delete L[k]; } } // otro coche, otro motor
        const v = Math.abs(pc.fw || 0), gas = g.inp.y > 0 ? g.inp.y : 0, r = caja(ctxCoche, v, Math.max(16, pc.max || 30), gas, dt), turbo = ['seis', 'boxer', 'turbo4'].includes(mt) || taller?.nx?.(pc)?.turbo > 0, carga = (.32 + .68 * gas) * (ctxCoche.corte > 0 ? .35 : 1), sc = (mt ? MOTORES[mt].vol : pc.bike ? .55 : 1) * voz[4], tono = pc.isTruck ? .75 : pc.bike ? 1.35 : 1, vivo = pc.hp > 0 ? son : 0, q = limita((r - 1100) / 1500, 0, 1);
        const mm = taller?.nx?.(pc), fuerte = 1 + (mm?.esc ? .18 + .05 * mm.esc : 0) + .22 * (mm?.libre ?? 0); cuerpo.sal.gain.setTargetAtTime(1.15 * Math.min(1.7, fuerte), A.currentTime, .2);
        const finge = raro ? 1 : mt ? .62 : 0; if (mt) { pon('mR', voz[0], .34 * finge * (1 - q * .85) * sc * vivo, r / voz[1] * tono); pon('mC', voz[2], (.06 + .3 * q) * finge * carga * sc * vivo, r / voz[3] * tono, undefined, 700 + r * .5 + gas * 4200); }
        // lo grabado: la mezcla sigue al régimen, y al pisar se abre
        tem += (Math.random() - .5) * dt * .5; tem *= Math.exp(-dt * 3); const ex = explosiones(r) * (1 + tem), W = mezcla(ex), D1 = !raro && (pc.isTruck || mt === 'diesel'), gan = raro ? 0 : (.34 + .26 * q) * (.62 + .38 * gas) * (ctxCoche.corte > 0 ? .6 : 1) * (pc.bike ? .6 : 1) * vivo, abre = 900 + r * .45 + gas * 3800;
        for (let i = 0; i < 4; i++) pon('g' + i, REGIMEN[i][0], D1 ? 0 : W[i] * gan, ex / REGIMEN[i][1] * (pc.bike ? 1.3 : 1), undefined, abre); pon('gd', 'diesel1', D1 ? gan * 1.15 : 0, ex * .8 / 33 * (pc.isTruck ? .85 : 1), undefined, abre);
        if (mt && (MOTORES[mt].petardea || mm?.libre || mm?.esc > 1) && gas0 > .6 && gas < .1 && r > 3600) petardos = 2 + Math.random() * 3 + 2 * (mm?.libre ?? 0) | 0; if (petardos > 0 && Math.random() < dt * 13) { petardos--; soplo(.05, .55 * vivo, 420, 120, .6); }
        const tie = window.__next?.campo?.suelo.brinca ?? 0; pon('rodar', 'rodar', (tie ? .3 + .5 * tie : .55) * limita(v / (tie ? 14 : 32), 0, 1) ** 1.4 * son, (tie ? .5 : .75) + v / 55); if (tie && v > 5 && Math.random() < dt * v * .35 * tie) soplo(.04, .2 * son * Math.random(), 900 + Math.random() * 1600, 500, 1.2); // piedras contra los bajos
         if (ctxCoche.sube) { ctxCoche.sube = false; if (turbo && gas > .3) soplo(.22, .16 * son, 5200, 1800); }
        if (turbo && gas0 > .5 && gas < .1 && r > 3200) soplo(.34, .22 * son, 6200, 1400); gas0 = gas; const ni = taller?.chorro ?? 0; if (ni > .2 && Math.random() < dt * 14) soplo(.16, .2 * ni * son, 2600, 3400, .5);
      } else { coche = null; for (const k of ['mR', 'mC', 'g0', 'g1', 'g2', 'g3', 'gd', 'rodar']) if (L[k]?.g) pon(k, k, 0); }
      // --- los tres coches más cercanos que se mueven ---
      if (M) trafico = dentro ? [] : g.cars.filter((c) => c !== pc && c.mode !== 'parked' && !c.burnt).map((c) => [Math.hypot(c.x - p.x, c.z - p.z), c]).filter((q) => q[0] < 48).sort((a, b) => a[0] - b[0]).slice(0, 3);
      for (let i = 0; i < 3; i++) { const q = trafico[i], k = 't' + i; if (!q) { if (L[k]?.g) pon(k, 'coche1', 0); continue; } const c = q[1], d = Math.hypot(c.x - p.x, c.z - p.z), v = Math.hypot(c.vx, c.vz), ac = (c.vx * (p.x - c.x) + c.vz * (p.z - c.z)) / (d || 1); pon(k, 'coche1', .7 * Math.max(0, 1 - d / 48) ** 1.8 * (.6 + v / 25) * (pc ? .55 : 1) * (c.mods?.nx?.esc ? 1.35 : 1) * son, (.95 + Math.min(v, 22) * .038) * (1 + limita(ac, -30, 30) / 200) * (c.isTruck ? .6 : c.bike ? 1.7 : 1), dir(c.x, c.z)); }
      // --- música ---
      if (pc && coche && !pc.bike && op.radio !== false && !cine && coche.nxRadio === undefined) { coche.nxRadio = 1; if (!g.radioI && !apagada) g.setRadio(1); else if (g.radioI) apagada = false; }
      if (pc && coche?.nxRadio === 1) { if (g.radioI) coche.nxRadio = 2; } else if (pc && coche?.nxRadio === 2 && !g.radioI) { apagada = true; coche.nxRadio = 3; } // si la apagas tú, no vuelve sola
      const suena = op.musica !== false && !pc && !dentro && !cine && !S.wanted && S.snd && !(vida && vida.ruidoso); vm += ((suena ? 1 : 0) - vm) * (1 - Math.exp(-dt * (suena ? .5 : 1.4))); musica.volume = limita(vm * .36, 0, 1);
      if (musica.paused || musica.ended) { if (suena && (tMus -= dt) < 0) { cual = 1 - cual; musica.src = DIR + 'paseo' + (cual + 1) + '.mp3'; tMus = 50 + Math.random() * 60; musica.play().catch(() => { tMus = 20; }); } } else if (vm < .01) musica.pause();
    },
  };
}
