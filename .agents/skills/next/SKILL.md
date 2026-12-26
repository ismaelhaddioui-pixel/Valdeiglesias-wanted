---
name: next
description: Trabajar en Valdeiglesias Next (carpeta next/) - coches, tuning, motores, casas y fincas, móvil del juego, salas de amigos, carreras, calidad gráfica o la app de Android. Úsala antes de tocar next/ o android/.
---
# Trabajar en Next
1. `docs/next.md` dice qué hace cada archivo. Abre solo los de tu tarea.
2. Todo cuelga de `window.__next`; el juego de siempre, de `window.__game`. Se enganchan en `next/main.js`.
3. Datos nuevos de la partida: dentro de `prog.nx()` (`next/progreso.js`). No cambies los nombres que ya hay.

| Quiero… | Toca |
| --- | --- |
| Añadir un coche | `OTROS` y `LARGO` en `scripts/next-coches.mjs`, `REPARTO` y `NOMBRE` en `next/flota.js`, `DE` en `next/motor.js`, `CARSHOP` en `game.js`, `CREDITOS.md` |
| Una pieza de taller | `PIEZAS` en `next/taller.js` y `monta()` en `next/flota.js` |
| Un mueble o un cultivo | `next/obra.js` (precio, nivel, medidas) y `next/piezas.js` (cómo se ve) |
| Un terreno en venta | `next/obra.js` y comprobar que no pisa calle ni casa |
| Un circuito o sitio de quedada | `next/carreras.js`, `next/lugares.js`, `SITIOS` en `next/salas.js` |
| Algo del móvil | `VISTAS` en `next/movil.js` |
| Datos que se mandan a los amigos | `empaqueta`/`desempaqueta` en `next/salas.js` **y** `nube/database.rules.json`, con su prueba |

## Trampas
- Lo que llega de otro jugador es texto sin fiar: `textContent`, nunca `innerHTML`.
- `customProgramCacheKey` tiene que cambiar si cambia el sombreador; si no, dos coches comparten el mismo.
- Los móviles flojos usan los archivos `-m` y el nivel Mínima: como mucho unas 210 órdenes de dibujo y 280.000 triángulos en el pueblo.
- `web-next/` se genera: no lo edites. `npm run next:navegador` lo rehace.
