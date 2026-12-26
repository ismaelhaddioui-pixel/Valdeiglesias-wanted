---
name: nuevo-bloque
description: Añadir o ampliar contenido en game.js (bloque nuevo, local, interior, personaje, misión, minijuego). Úsala antes de escribir código del juego.
---
# Añadir un bloque a game.js

1. **¿Hace falta código?** Las frases y las misiones de «ve allí, despista a la policía, pelea» van en `historia/*.yaml`.
2. **Número libre:** `npm run -s mapa -- libre`. Mira también los PR abiertos, por si otro lo ha cogido.
3. **Busca antes de crear:** `npm run -s mapa -- busca <palabra>`. El juego ya tiene casi todas las piezas (`docs/GUIA.md`, «Piezas útiles»).
4. **Mira a quién afectas:** `npm run -s mapa -- quien <función>` con cada función que vayas a ampliar.
5. **Escribe** al final de los bloques, antes de `boot()`:
   - comentario `//  BLOQUE N · qué trae`, como los demás;
   - `buildBlockN()` llamada en `boot()` y, solo si hace falta, `updBlockN(dt)` llamada en `update(dt)`;
   - para ampliar una función: `const antesN = f; f = function (...a) { const r = antesN(...a); …; return r; }`. Devuelve siempre lo que devolvía;
   - lo que se guarda, en `save()`/`applySave()`, con valor por defecto para las partidas viejas.
6. **Pruébalo:** las pruebas de `AGENTS.md` y además una captura del sitio, en ordenador y en móvil. Comprueba que ningún aviso tapa a otro.
7. **Apúntalo** en `docs/GUIA.md` (una o dos líneas por bloque) y los recursos de fuera en `CREDITOS.md`.
