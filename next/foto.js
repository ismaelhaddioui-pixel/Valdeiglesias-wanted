// La ortofoto oficial leída en memoria: la usan la hierba y los tejados para saber qué hay en cada punto.
export const CERCA = [-820, -760, 1640]; // esquina y lado de la foto de cerca, en metros del juego
let pide = null;
export function foto() {
  return pide ??= new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), L = c.width = c.height = 2048, x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, L, L); const px = x.getImageData(0, 0, L, L).data;
    ok({ px, L, en(X, Z) { const a = Math.floor((X - CERCA[0]) / CERCA[2] * L), b = Math.floor((Z - CERCA[1]) / CERCA[2] * L); return a < 0 || b < 0 || a >= L || b >= L ? -1 : (b * L + a) * 4; } }); }; im.onerror = () => ok(null); im.src = 'next/pueblo/cerca-m.webp'; });
}
