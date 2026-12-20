# Valdeiglesias Wanted: guía para trabajar en el juego

Juego 3D estilo GTA de San Martín de Valdeiglesias (Madrid). Se juega en el navegador (móvil y ordenador).
Web: https://ismaelhaddioui-pixel.github.io/Valdeiglesias-wanted/ (GitHub Pages, rama `main`).

## Cómo trabajar sin pisarnos
- Hay dos personas (cada una con su Claude) tocando el juego. **Nunca subas directo a `main`.**
- Crea una rama (`git checkout -b nombre-del-cambio`), haz tus cambios y abre un Pull Request.
  Ismael revisa y lo junta. Así nadie borra lo del otro.
- Antes de empezar, baja lo último: `git pull origin main`.
- Haz cambios pequeños y en partes separadas (por ejemplo: un personaje, una misión, un interior).
- Escribe en español: textos del juego, nombres de commits y mensajes.

## Archivos
- `index.html`: la página, el menú, el HUD y los estilos.
- `game.js`: todo el juego (unas 6.500 líneas). Usa Three.js r128 desde cdnjs.
- `data.json`: calles y edificios reales del pueblo (sacados de OpenStreetMap).
- `music/`, `sfx/`, `voz/`: música, efectos y voces (`voz/map.js` dice dónde está cada frase).
- `lib/three.min.js`: Three.js r128 guardado en el repo (antes venía de cdnjs), para que funcione sin conexión.
- `manifest.webmanifest`, `icons/` y `sw.js`: el juego se puede instalar como app (PWA).
  En iPhone: Safari → Compartir → «Añadir a pantalla de inicio». `sw.js` guarda los archivos para
  que cargue rápido y abra sin conexión. Si añades un archivo básico a la lista `CORE` de `sw.js`,
  sube el número de `CACHE` (`vw-v1` → `vw-v2`). La música no pasa por el service worker (Safari la pide por trozos).

## Cómo está organizado `game.js`
- Está hecho por **bloques** que se añaden uno detrás de otro. Cada bloque tiene una función
  `buildBlockN()` que se llama al arrancar (en `boot()`) y otra `updBlockN(dt)` que se llama en cada fotograma.
- Lo nuevo va mejor en un bloque o función nueva, en vez de reescribir lo que ya hay.
- Piezas útiles:
  - `mk(id, lat, lon, ...)` / `placeDoor(...)`: poner una puerta o local en el mapa.
  - `roomShell(id, índice, ancho, fondo, pared, suelo, techo)` + `finishRoom(R)`: interiores.
    Cada interior usa un índice distinto (ya están usados del 0 al 27).
  - `addChar({...})` / `mkChar({...})`: personajes con frases (`lines`) y opciones (`extra`).
  - `roomNPC(sala, x, z, giro, aspecto, nombre)`: gente dentro de los locales.
  - `SHOPS`, `ITEMS`, `WEAP`, `HOURS`: tiendas, objetos, armas y horarios.
  - `openDlg({ name, text, opts })`: diálogos.
  - Pausa (bloque 18): el juego no avanza mientras `isPaused()` es verdad (menú ☰, mapa, misiones,
    inventario, rueda de armas, guardar/cargar o la pantalla de pausa de Esc). Si añades una ventana
    a pantalla completa que deba parar el juego, añádela ahí. Los diálogos, tiendas y el móvil no pausan.
  - `markShop()` repinta la tienda abierta (qué puedes pagar y cuántos tienes).
  - Resolución automática (`autoRes`): baja la resolución si el móvil va lento. No cambies
    `renderer.setPixelRatio` a mano; usa `applyQuality()`.
- Las coordenadas del mundo salen de lat/lon: `x = (lon + 4.39865) * 84849`, `z = -(lat - 40.3625) * 111030`.
- `window.__game` expone muchas cosas internas para probar desde la consola del navegador.

## Antes de subir
- Comprueba que no hay errores de sintaxis: `node -e "new Function(require('fs').readFileSync('game.js','utf8'))"`.
- Ábrelo en el navegador y prueba lo que has cambiado, en móvil también si tocas controles o HUD.

## Normas del juego
- Los personajes son gente real del pueblo y están de acuerdo, pero no se pone a nadie en situaciones
  que le puedan perjudicar de verdad.
- Nada de personajes, logos ni música con derechos de autor (series, pelis, marcas…). Todo inventado.
