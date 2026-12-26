// Lo que se le hace a un coche en un taller sin cartel: graves que mueven la chapa, y trucajes que la Guardia Civil reconoce por la calle.
const D = window.document;
/** ¿Qué lleva de ilegal? 0 = nada. Cuanto más, desde más lejos lo reconocen. */
export const delito = (m) => (m?.cent ?? 0) + (m?.libre ?? 0) + ((m?.bajo ?? 0) > 2 ? 1 : 0);
/** Metros a los que te calan, según lo que lleves y si vas haciendo ruido. */
export const teCalan = (m, ruido) => { const d = delito(m); return d ? 16 + d * 6 + (ruido ? 14 : 0) : 0; };
/** Bases propias, en dieciseisavos: k = bombo, b = nota del grave (semitonos sobre 41 Hz), c = palmada, h = platillo. */
export const BASES = [
  { n: 'Pinar', bpm: 96, k: [0, 6, 8, 11], b: [[0, 0, 3], [3, 0, 2], [6, 3, 2], [8, 0, 3], [11, 5, 2], [14, 3, 2]], c: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  { n: 'Pantano', bpm: 140, k: [0, 7, 10], b: [[0, 0, 6], [7, 0, 3], [10, -2, 5]], c: [8], h: [0, 2, 3, 4, 6, 8, 10, 11, 12, 13, 14, 15] },
  { n: 'La Nueva', bpm: 128, k: [0, 4, 8, 12], b: [[2, 0, 2], [6, 0, 2], [10, 3, 2], [14, -2, 2]], c: [4, 12], h: [2, 6, 10, 14] },
];
export function creaClandestino(g, op, { taller, coches }) {
  const S = g.S, b = D.createElement('button'); b.id = 'bBajo'; b.className = 'cb'; b.textContent = 'GRAVES'; b.title = 'Equipo de graves (tecla U)'; D.getElementById('btns')?.append(b);
  const st = D.createElement('style'); st.textContent = '#bBajo{display:none}body.nxBajo #bBajo{display:flex}#bBajo.on{color:#17120a;background:#ffb400}'; D.head.append(st);
  let on = false, cual = 0, paso = 0, sig = 0, A = null, bus = null, pum = 0, visto = 0, cd = 0, tM = 0, bailan = [], tB = 0; const m = () => { const c = g.player.car; return c && !c.aire && !c.agua && !c.tren && !c.bike ? taller.nx(c) : null; };
  function monta() { A = g.AC; if (!A) return false; bus = A.createGain(); const w = A.createWaveShaper(), n = 512, c = new Float32Array(n), co = A.createDynamicsCompressor(); for (let i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * 2.4); w.curve = c; co.threshold.value = -10; bus.connect(w); w.connect(co); co.connect(g.master); return true; }
  const env = (n, t, v, d) => { n.gain.setValueAtTime(.0001, t); n.gain.exponentialRampToValueAtTime(v, t + .006); n.gain.exponentialRampToValueAtTime(.0008, t + d); };
  function nota(f0, f1, t, d, v, tipo = 'sine') { const o = A.createOscillator(), q = A.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(d, .09)); env(q, t, v, d); o.connect(q); q.connect(bus); o.start(t); o.stop(t + d + .03); }
  let ruido = null; function soplo(t, d, v, f) { if (!ruido) { ruido = A.createBuffer(1, A.sampleRate * .5, A.sampleRate); const x = ruido.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = A.createBufferSource(), q = A.createGain(), h = A.createBiquadFilter(); s.buffer = ruido; h.type = f > 5000 ? 'highpass' : 'bandpass'; h.frequency.value = f; env(q, t, v, d); s.connect(h); h.connect(q); q.connect(bus); s.start(t); s.stop(t + d + .02); }
  function toca(i, t, dur, nivel) { const B = BASES[cual], v = .3 + .2 * nivel; if (B.k.includes(i)) { nota(150, 44, t, .3, v * 1.2); pum = Math.max(pum, t); } for (const [p, s, l] of B.b) if (p === i) { const f = 41.2 * 2 ** (s / 12) * (nivel > 1 ? 1 : 1.5); nota(f * 1.5, f, t, dur * l, v); nota(f * 3, f * 2, t, dur * l * .7, v * .3, 'triangle'); } if (B.c.includes(i)) soplo(t, .16, .22, 1700); if (B.h.includes(i)) soplo(t, .04, .07, 8000); }
  const cambia = () => { if (!m()?.bajo) return; if (!on) { on = true; cual = cual % BASES.length; } else if (cual < BASES.length - 1) cual++; else { on = false; cual = 0; } if (on) { if (g.radioI) g.setRadio(0); g.hint('Graves: ' + BASES[cual].n, 1.6); } else g.hint('Graves apagados', 1.2); b.classList.toggle('on', on); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); cambia(); }); addEventListener('keydown', (e) => { if (e.code === 'KeyU' && !e.repeat && !/INPUT|TEXTAREA/.test(e.target?.tagName) && g.player.car && !g.uiOpen()) cambia(); });
  const suelta = () => { for (const p of bailan) if (p.g.userData.accion?.n === 'Baile') p.g.userData.accion = null; bailan = []; };
  return {
    cambia, get suena() { return on; }, get base() { return BASES[cual].n; }, delito: () => delito(m()), get canal() { return bus; },
    antes(dt) {
      if (!(dt > 0)) return; const c = g.player.car, q = m(), hay = !!q?.bajo && !S.inside && !g.cine; if ((tM -= dt) < 0) { tM = .4; D.body.classList.toggle('nxBajo', hay && !taller.on); } if (on && !hay) { on = false; b.classList.remove('on'); }
      if (on && (bus || monta())) { const B = BASES[cual], d = 60 / B.bpm / 4, t = A.currentTime; bus.gain.setTargetAtTime(S.snd && op.sonido !== false ? 1 : 0, t, .05); if (sig < t - .3) { sig = t + .05; } while (sig < t + .16) { toca(paso % 16, sig, d, q.bajo); sig += d; paso++; }
        const e = coches.est?.get(c); if (e && pum && t >= pum) { e.h.v += .28 * q.bajo; e.p.v += (Math.random() - .5) * .1 * q.bajo; pum = 0; } // la chapa salta con el bombo
        if ((tB -= dt) < 0) { tB = .7; suelta(); if (Math.hypot(c.vx, c.vz) < 1.5) for (const p of g.peds) { if (bailan.length >= (op.directo ? 6 : 12)) break; if (p.st !== 'down' && p.g?.visible && Math.hypot(p.x - c.x, p.z - c.z) < 9 + q.bajo * 3) { p.g.userData.accion = { n: 'Baile', bucle: true, t: Math.random() * 2, v: B.bpm / 110 }; bailan.push(p); } } }
      } else if (bailan.length) suelta();
      // te reconocen por el coche
      cd -= dt; const lim = c && !S.inside && S.wanted === 0 && !S.mission && cd <= 0 ? teCalan(q, on || g.inp.y > .8) : 0; if (!lim) { visto = 0; return; } let cerca = null; for (const o of g.cars) if (o.police && o !== c && !o.burnt && Math.hypot(o.x - c.x, o.z - c.z) < lim) { cerca = o; break; } if (!cerca) for (const o of g.brawlers) if (o.cop && o.st !== 'down' && Math.hypot(o.x - c.x, o.z - c.z) < lim) { cerca = o; break; }
      if (!cerca) { visto = Math.max(0, visto - dt); return; } if (visto === 0) g.hint('Esa patrulla está mirando tu coche: levanta el pie o piérdete', 2.4); if ((visto += dt) > 2.6) { visto = 0; cd = 150; g.setWanted(Math.min(3, 1 + (delito(q) > 2 ? 1 : 0))); g.banner('¡ESE COCHE ESTÁ TRUCADO!', 'La Guardia Civil te ha reconocido', 3); }
    },
  };
}

