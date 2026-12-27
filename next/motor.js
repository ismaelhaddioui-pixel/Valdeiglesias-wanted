// Motores de verdad: cada uno sale de aceleraciones grabadas (CC0, ver CREDITOS.md), enderezadas a varios regímenes fijos. Aquí
// solo se decide qué dos trozos suenan y a qué tono; así un seis en línea turbo, un bóxer o un V8 no se parecen en nada.

/** f: explosiones por segundo al ralentí y al corte; b: trozos [muestra donde empieza, largo, explosiones por segundo] a 32 kHz. */
export const HZ = 32000;
export const MOTORES = {
  coche: { n: 'Cuatro cilindros', f: [27, 192], vol: .9, b: [[3200, 67644, 26], [77244, 41259, 44], [124903, 24186, 82], [155489, 34932, 100], [196821, 34572, 122], [237793, 34964, 146], [279157, 34847, 185]] },
  seis: { n: 'Seis en línea turbo', f: [38, 400], vol: 1.1, turbo: 1, petardea: 1, b: [[3200, 59882, 35], [69482, 9032, 100], [84914, 11835, 140], [103149, 34032, 185], [143581, 34806, 240], [184787, 30948, 310], [222135, 34775, 390]] },
  plano: { n: 'Seis cilindros atmosférico', f: [37, 372], vol: 1.05, petardea: 1, b: [[3200, 59882, 35], [69482, 18626, 100], [94508, 34020, 128], [134928, 34502, 165], [175830, 34491, 215], [216721, 33281, 275], [256402, 34970, 350]] },
  boxer: { n: 'Bóxer turbo', f: [25, 250], vol: 1.1, turbo: 1, petardea: 1, b: [[3200, 59116, 24], [68716, 11405, 46], [86521, 34437, 85], [127358, 34524, 110], [168282, 34843, 140], [209525, 35089, 175], [251014, 34776, 210], [292190, 34592, 243]] },
  turbo4: { n: 'Dos litros turbo', f: [28, 212], vol: 1.05, turbo: 1, petardea: 1, b: [[3200, 67644, 26], [77244, 8045, 60], [91689, 30153, 95], [128242, 29294, 125], [163936, 29268, 160], [199604, 35292, 200]] },
  v8: { n: 'V8', f: [64, 440], vol: 1.2, petardea: 1, b: [[3200, 34380, 68], [43980, 31212, 118], [81592, 33568, 145], [121560, 27824, 212], [155784, 34980, 300], [197164, 35053, 360], [238617, 34805, 425]] },
  v12: { n: 'V12', f: [84, 345], vol: 1.1, petardea: 1, b: [[3200, 8974, 125], [18574, 9257, 170], [34231, 16375, 225], [57006, 12916, 275], [76322, 17924, 325]] },
  diesel: { n: 'Diésel', f: [28, 118], vol: 1, turbo: 1, b: [[3200, 70576, 30], [80176, 58567, 38.3], [145143, 34155, 60], [185698, 34162, 83]] },
  mono: { n: 'Monocilíndrico', f: [24, 78], vol: .9, b: [[3200, 31627, 42.5], [41227, 20145, 51], [67772, 26149, 60]] },
  tetra: { n: 'Cuatro en línea de moto', f: [44, 330], vol: .9, petardea: 1, b: [[3200, 75348, 43], [84948, 34161, 141], [125509, 35088, 172], [166997, 34872, 198], [208269, 27936, 227]] },
};
export const DE = { zaeta: 'seis', kiri10: 'seis', horiz: 'seis', bav2: 'plano', bav3: 'plano', roadster: 'plano', libeccio: 'plano', pleya: 'boxer', padel: 'turbo4', sigil: 'turbo4', asti: 'turbo4', kiri86: 'turbo4', suvx: 'v8', titan: 'v8', exter: 'v8', lifted: 'v8', bokaroo: 'v8', eugene: 'v8', riverside: 'v8', gourami: 'v12', saba: 'v12', conquer: 'diesel', furgon: 'diesel', lct: 'diesel' };
/** Motor que lleva un vehículo. */
export const motorDe = (c) => c.agua || c.aire || c.tren ? c.motor ?? 'coche' : c.isTruck ? 'diesel' : c.bike ? { cross: 'mono', ciclo: 'mono', moto: 'tetra' }[c.bike] ?? null : DE[c.nxF?.n] ?? (c.vk === 'van' ? 'diesel' : 'coche');
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
/** Explosiones por segundo de este motor a estas revoluciones (900 al ralentí, 6.600 al corte). */
export const explosiones = (t, rpm) => { const [a, b] = MOTORES[t].f; return a + (lim(rpm, 850, 6700) - 900) / 5700 * (b - a); };
/** Cuánto suena cada trozo: como mucho dos a la vez y siempre con la misma energía en total. */
export function mezcla(t, f) {
  const B = MOTORES[t].b, n = B.length; let i = 0; while (i < n - 2 && f > B[i + 1][2]) i++;
  // cada trozo aguanta solo casi todo su terreno y el cambio se hace a mitad de camino: dos motores a la vez hacen batido
  const u = lim(Math.log(f / B[i][2]) / Math.log(B[i + 1][2] / B[i][2]), 0, 1), w = lim((u - .3) / .4, 0, 1); return B.map((_, k) => k === i ? Math.cos(w * Math.PI / 2) : k === i + 1 ? Math.sin(w * Math.PI / 2) : 0);
}
/** Un motor sonando. da(tipo) devuelve su grabación ya leída, o null si aún no está. */
export function creaMotor(A, da, destino) {
  const lp = A.createBiquadFilter(), sal = A.createGain(), pan = A.createStereoPanner ? A.createStereoPanner() : null; lp.type = 'lowpass'; lp.Q.value = .5; sal.gain.value = 0; lp.connect(sal); if (pan) { sal.connect(pan); pan.connect(destino); } else sal.connect(destino);
  let tipo = null, N = []; const mata = (q, en = .12) => { q.v.gain.setTargetAtTime(0, A.currentTime, en / 3); q.s.stop(A.currentTime + en + .05); q.s.onended = () => q.v.disconnect(); };
  return {
    get suena() { return N.filter(Boolean).length; }, get tipo() { return tipo; },
    /** t: motor; f: explosiones por segundo; vol; abre: hasta qué agudo se oye (gas); lado: -1 a 1. */
    pon(t, f, vol, abre, lado = 0) {
      const T = A.currentTime, b = da(t); if (!b || vol < .003) { sal.gain.setTargetAtTime(0, T, .06); if (vol < .003 && N.length) { for (const q of N) if (q) mata(q, .3); N = []; } return; }
      if (tipo !== t) { for (const q of N) if (q) mata(q); N = []; tipo = t; } const M = MOTORES[t], w = mezcla(t, f);
      for (let i = 0; i < M.b.length; i++) {
        const [ini, largo, F] = M.b[i]; let q = N[i]; if (w[i] < .01) { if (q) { mata(q); N[i] = null; } continue; }
        if (!q) { const s = A.createBufferSource(), v = A.createGain(); s.buffer = b; s.loop = true; s.loopStart = ini / HZ; s.loopEnd = (ini + largo) / HZ; s.playbackRate.value = f / F; v.gain.value = 0; s.connect(v); v.connect(lp); s.start(0, s.loopStart + Math.random() * largo / HZ * .9); q = N[i] = { s, v }; }
        q.v.gain.setTargetAtTime(w[i], T, .03); q.s.playbackRate.setTargetAtTime(f / F, T, .025);
      }
      sal.gain.setTargetAtTime(vol * M.vol, T, .04); lp.frequency.setTargetAtTime(abre, T, .05); if (pan) pan.pan.setTargetAtTime(lado, T, .06);
    },
  };
}
