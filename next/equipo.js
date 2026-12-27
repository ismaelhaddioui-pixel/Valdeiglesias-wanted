// Con qué calidad se empieza según el aparato. Es lo que hacen los motores grandes con sus perfiles por equipo
// (los «Device Profiles» de Unreal): no se pide lo mismo a una gráfica de gama de entrada que a una de gama alta.
// minimo: gráfica de entrada, a 30 fotogramas fijos · bajo: gama media · medio: móvil potente u ordenador.

/** gpu = nombre que da el navegador; mem = GB que declara (Chrome nunca dice más de 8). */
export function clase(gpu = '', mem = 0, tactil = true) {
  const s = gpu.toLowerCase(), n = (re) => { const m = s.match(re); return m ? +m[1] : 0; };
  if (/swiftshader|llvmpipe|software|basic render/.test(s)) return tactil ? 'bajo' : 'medio'; // sin gráfica: lo ajusta solo la medida
  if (!tactil) return /rtx|radeon rx [5-9]\d{3}|radeon pro w|arc\W+(\(tm\)\s*)?[ab][57]|apple m\d+ (pro|max|ultra)|gtx 1(08|07)0/.test(s) ? 'ultra' : /gtx 1\d{3}|apple m\d|radeon rx \d{3}|arc/.test(s) ? 'alto' : 'medio';
  if (/powervr|imagination/.test(s)) return /dxt|dxtp/.test(s) ? 'medio' : 'minimo'; // las GE, GM y BXM de los móviles baratos
  const ma = n(/mali-g(\d+)/); if (/immortalis|xclipse/.test(s)) return 'medio';
  if (ma) return [77, 78, 615, 710, 715, 720, 725, 925].includes(ma) ? 'medio' : [31, 51, 52].includes(ma) ? 'minimo' : 'bajo';
  if (/mali-(t|4)/.test(s)) return 'minimo';
  const ad = n(/adreno[^\d]*(\d{3})/); if (ad) return ad < 612 ? 'minimo' : ad >= 830 || [650, 660, 730, 735, 740, 750].includes(ad) ? 'medio' : 'bajo';
  return mem && mem <= 3 ? 'minimo' : 'bajo';
}
/** Nombre de la gráfica, si el navegador lo dice. */
export function grafica(gl) { try { const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch { return ''; } }
/** Compuerta de ritmo: deja pasar un fotograma cada `cada` ms, para ir a 30 clavados en vez de saltar entre 60 y 20. */
export function compuerta(cada) { let prox = 0; return (t) => { if (t < prox - 4) return false; prox = Math.max(prox + cada, t + cada * .5); return true; }; }
