// Que vaya fluido en cualquier equipo. Primero se ajusta la resolución; si bajarla no arregla nada es que el límite está en
// cuántas cosas hay a la vista, así que se devuelve la nitidez y se acorta lo que se dibuja a lo lejos.
export const ESCALAS = [.6, .7, .8, .9, 1, 1.25, 1.5, 1.75], VISTAS = [1, .75, .55, .4];
/** `cuadro` = lo que debe durar un fotograma: 16,7 ms a 60 y 33,3 en los equipos que van a 30 fijos. */
export function creaRitmo(inicio = 4, tope = ESCALAS.length - 1, cuadro = 16.7) {
  let i = Math.min(inicio, tope), j = 0, suma = 0, n = 0, bien = 0, techo = tope, enfriar = 0, antes = null, saltar = 0, fijo = false, q = cuadro / 16.7;
  const cambia = (m) => { antes = m; bien = 0; saltar = 350; return true; };
  return {
    get i() { return i; }, get vista() { return j; }, get fijo() { return fijo; },
    /** Ya no queda nada que recortar aquí y sigue sin llegar: toca bajar de calidad. */
    get agotado() { return i === 0 && j === VISTAS.length - 1; },
    reinicia(c = cuadro) { q = c / 16.7; i = Math.min(inicio, tope); j = 0; techo = tope; suma = n = bien = enfriar = 0; antes = null; fijo = false; saltar = 1500; },
    /** Recibe lo que ha tardado un fotograma (ms). Devuelve true si ha cambiado algo. */
    mide(ms) {
      if (fijo || ms > 400 || ms <= 0) return false;
      if (saltar > 0) { saltar -= ms; return false; } // tras un cambio, el primer instante no cuenta
      suma += ms; n++; if (suma < 1100) return false;
      const m = suma / n; suma = n = 0; if (enfriar > 0 && --enfriar === 0) techo = tope;
      const A = antes; antes = null;
      if (A && A.que === 'res' && m > A.m * .95) { // menos píxeles y sigue igual: no es la resolución
        if (j < VISTAS.length - 1) { i = A.i; j++; return cambia({ que: 'vista', m, i }); }
        i = A.i; fijo = m > 21 * q; return true; // ni una cosa ni la otra (ahorro de batería, pantalla a 30): se queda nítido y quieto
      }
      if (m > 20.5 * (q > 1 ? .92 * q : 1)) {
        if (i > 0) { const de = i; i = Math.max(0, i - (m > 34 * q ? 2 : 1)); techo = Math.max(i, de - 1); enfriar = 30; return cambia({ que: 'res', m, i: de }); }
        if (j < VISTAS.length - 1) { j++; return cambia({ que: 'vista', m, i }); }
        return false;
      }
      bien = m < 17.8 * q ? bien + 1 : 0;
      if (bien >= 4 && i < techo) { i++; bien = 0; saltar = 350; return true; }
      if (bien >= 12 && i === techo && j > 0 && enfriar === 0) { j--; enfriar = 30; bien = 0; saltar = 350; return true; }
      return false;
    },
  };
}
