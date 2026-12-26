# Relevo · 25-12-2026 · fluidez, conducción, sonido, calle e interfaz

**Hecho:** menos cosas dibujadas a lo lejos, resolución automática en todos los equipos, conducción nueva, sonido ambiente y motor con marchas, terrazas con gente, palomas y banderines, y mandos con iconos translúcidos. Detalle y medidas en `docs/next.md`.

**Dónde está:** rama `valdeiglesias-next`. El juego publicado no cambia: lo añadido a `game.js` solo actúa si existe `window.__next`.

**Siguiente paso, por orden:**
1. Medir FPS en el móvil y el ordenador de quien prueba (`__next.ritmo` dice la escala elegida y `__next.op.nivel` el nivel).
2. Jugar las tres carreras enteras con la conducción nueva y ajustar `fuerza` y `goma` en `next/carreras.js`.
3. Sonidos propios para policía, camión y moto en marcha.
4. Modelos nuevos para policía, bomberos y motos.

**Bloqueos:** falta permiso de escritura en el repositorio para subir la rama y abrir la petición de cambios.
