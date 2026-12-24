// Resolución que se ajusta sola en el móvil: sube si va sobrado, baja si no llega, y no baja en balde
// cuando el límite no son los gráficos (ahorro de batería o pantalla a 30).
export const ESCALAS = [.8, .9, 1, 1.25, 1.5];
export function creaRitmo(inicio = 2, tope = ESCALAS.length - 1) {
  let i = Math.min(inicio, tope), suma = 0, n = 0, bien = 0, techo = tope, enfriar = 0, antes = 0, enVano = 0, fijo = false, saltar = 0;
  return {
    get i() { return i; }, get fijo() { return fijo; },
    /** Recibe lo que ha tardado un fotograma (ms). Devuelve true si ha cambiado de escalón. */
    mide(ms) {
      if (fijo || ms > 250 || ms <= 0) return false;
      if (saltar > 0) { saltar -= ms; return false; } // tras un cambio, el primer instante no cuenta
      suma += ms; n++; if (suma < 2200) return false;
      const m = suma / n; suma = n = 0; if (enfriar > 0 && --enfriar === 0) techo = tope;
      if (antes) { enVano = m > antes * .93 ? enVano + 1 : 0; antes = 0; if (enVano >= 2) { i = Math.min(inicio, tope); fijo = true; return true; } }
      if (m > 23.5 && i > 0) { antes = m; techo = i - 1; enfriar = 25; i--; bien = 0; saltar = 500; return true; }
      bien = m < 17.8 ? bien + 1 : 0;
      if (bien >= 2 && i < techo) { i++; bien = 0; saltar = 500; return true; }
      return false;
    },
  };
}
