// Cómo suenan las armas: la grabación del arma (CC0, ver CREDITOS.md), un golpe grave que se nota en el pecho, el eco del pueblo
// o del cuarto y el casquillo que cae. Todo se programa en el reloj del sonido en el mismo instante en que sale el fogonazo.
import { limita } from './fisica.js';
/** Trozos de la pista g-armas.mp3: [segundo, duración]. */
export const TROZOS = {pistola1: [0.0, 0.7], pistola2: [0.79, 0.7], revolver1: [1.58, 0.95], revolver2: [2.62, 0.95], subfusil1: [3.66, 0.42], subfusil2: [4.17, 0.42], subfusil3: [4.68, 0.42], fusil1: [5.19, 0.65], fusil2: [5.93, 0.65], fusil3: [6.67, 0.65], escopeta1: [7.41, 1.1], escopeta2: [8.6, 1.1], precision1: [9.79, 1.5], precision2: [11.38, 1.5], explosion: [12.97, 3.2], casquillo1: [16.26, 0.7], casquillo2: [17.05, 0.7], saca: [17.84, 0.75], corredera: [18.68, 0.75], cerrojo: [19.52, 0.75], seco: [20.36, 0.22], rebote1: [20.67, 0.9], rebote2: [21.66, 0.36], rebote3: [22.11, 0.36], impacto1: [22.56, 0.22], impacto2: [22.87, 0.202], chapa1: [23.162, 0.3], chapa2: [23.552, 0.3]};
/** voz: grabaciones entre las que elige; v: volumen; g: golpe grave; eco: cuánto retumba; casq: segundos hasta el casquillo; corto: ráfaga. */
export const VOCES = {
  pistola: { voz: ['pistola1', 'pistola2'], v: .95, g: .55, eco: .8, casq: .42 }, revolver: { voz: ['revolver1', 'revolver2'], v: 1.05, g: .8, eco: 1 },
  subfusil: { voz: ['subfusil1', 'subfusil2', 'subfusil3'], v: .8, g: .4, eco: .5, casq: .4, corto: 1 }, fusil: { voz: ['fusil1', 'fusil2', 'fusil3'], v: .9, g: .6, eco: .8, casq: .45, corto: 1 },
  escopeta: { voz: ['escopeta1', 'escopeta2'], v: 1.1, g: 1, eco: 1.1, luego: ['corredera', .34] }, precision: { voz: ['precision1', 'precision2'], v: 1.15, g: 1, eco: 1.4, luego: ['cerrojo', .5], casq: .95 },
  misil: { voz: ['explosion'], v: .5, g: .5, eco: .6, tono: 1.7 }, explosion: { voz: ['explosion'], v: 1.3, g: 1.5, eco: 1.6, lejos: 420 },
};
export function creaDisparos(A, destino, { recorta, agacha }) {
  const sal = A.createGain(), lim = A.createDynamicsCompressor(), ent = A.createGain(), e1 = A.createDelay(1), e2 = A.createDelay(1), f1 = A.createBiquadFilter(), g1 = A.createGain(), g2 = A.createGain(), P = {}, colas = {}; let buf = null, salto = 0;
  lim.threshold.value = -5; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .09; sal.gain.value = 1.55; sal.connect(lim); lim.connect(destino);
  e1.delayTime.value = .17; e2.delayTime.value = .39; f1.type = 'lowpass'; f1.frequency.value = 1500; g1.gain.value = .3; g2.gain.value = .15; ent.connect(e1); e1.connect(f1); ent.connect(e2); e2.connect(f1); e1.connect(g1); f1.connect(g1); f1.connect(g2); g1.connect(sal); g2.connect(sal);
  const pica = (n, vol, tasa, t, { lado = 0, corte = 0, eco = 0, clave } = {}) => {
    const q = TROZOS[n]; if (!buf || !q || vol < .004) return false; const s = A.createBufferSource(), v = A.createGain(); let u = v; s.buffer = buf; s.playbackRate.value = tasa; v.gain.value = vol; s.connect(v);
    if (corte) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; u.connect(f); u = f; } if (lado && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = lado; u.connect(p); u = p; } u.connect(sal); if (eco) { const x = A.createGain(); x.gain.value = eco; u.connect(x); x.connect(ent); }
    if (clave) { const a = colas[clave]; if (a) a.gain.setTargetAtTime(0, t + .012, .022); colas[clave] = v; } // en ráfaga cada tiro corta la cola del anterior: se oyen todos, sin barro
    s.start(t, q[0] + salto, q[1]); s.onended = () => u.disconnect(); return true;
  };
  return {
    pica: (n, vol, tasa = 1, o) => pica(n, vol, tasa, A.currentTime + (o?.en ?? 0), o), get listo() { return !!buf; }, P,
    pon(b) { buf = b; const d = b.getChannelData(0); let i = 0; while (i < 6000 && Math.abs(d[i]) < .03) i++; salto = i < 6000 ? Math.max(0, i / b.sampleRate - .0015) : 0; },
    /** k: arma; d: metros hasta quien dispara (0 = tú); lado: -1 a 1; dentro: en un interior. */
    suena(k, d = 0, lado = 0, dentro = false) {
      const V = VOCES[k] ?? VOCES.pistola, t = A.currentTime + Math.min(.6, d / 340), R = Math.random, lejos = V.lejos ?? 170, a = d < 2 ? 1 : Math.max(0, 1 - d / lejos) ** 1.7 * .85; if (a <= 0) return true;
      e1.delayTime.value = dentro ? .031 : .17; e2.delayTime.value = dentro ? .057 : .39; const n = V.voz[P[k] = ((P[k] ?? -1) + 1 + (V.voz.length > 2 ? R() * 2 | 0 : 0)) % V.voz.length];
      if (!pica(n, V.v * a, (V.tono ?? 1) * (.97 + R() * .06), t, { lado, corte: d > 6 ? Math.max(700, 9000 / (1 + d / 16)) : 0, eco: V.eco * (dentro ? .8 : .55 + Math.min(.6, d / 80)), clave: V.corto ? k + (d < 2 ? '' : 'x') : null })) return false;
      if (d < 25) { const o = A.createOscillator(), v = A.createGain(), u = V.g * a * (recorta ? .35 : .6); o.frequency.setValueAtTime(recorta ? 260 : 150, t); o.frequency.exponentialRampToValueAtTime(recorta ? 95 : 42, t + .09); v.gain.setValueAtTime(u, t); v.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(v); v.connect(sal); o.start(t); o.stop(t + .14); o.onended = () => v.disconnect(); }
      if (d < 2) { if (V.casq && (!V.corto || P[k] !== P.uc)) { P.uc = P[k]; pica(R() < .5 ? 'casquillo1' : 'casquillo2', .13, .9 + R() * .3, t + V.casq + R() * .08, { lado: .25 }); } if (V.luego) pica(V.luego[0], .4, 1, t + V.luego[1]); agacha?.(limita(V.v * .6, .3, .7)); }
      return true;
    },
  };
}
