# 0001 · Motor de nueva generación

**Estado:** propuesta. La deciden Ismael, su hermano y Said. · 2026-12-24

## Dónde estamos
Hay dos motores en el repo: el juego (Three.js, `game.js`) y uno de pruebas (Babylon.js + Havok, `src/`).
El de pruebas tiene mejor base (tipos, física, tests), pero no tiene misiones, interiores ni los modelos nuevos, y hoy se ve peor que el juego.
Meter Unreal sin decidir nada más serían tres motores para tres personas.

## Opciones
| | Three.js mejorado | Babylon + Havok | Unreal 5.9 para PC | Unreal 5.9 en la web |
| --- | --- | --- | --- | --- |
| Salto visual | medio | medio | muy grande | medio: sin Nanite y con el renderizador de móvil |
| Móvil | sí, ya funciona | sí | no | experimental; pide iOS 27 |
| Se abre con un enlace | sí | sí | no, se descarga | sí, con descarga grande |
| Aprovecha lo hecho | todo | mapa y datos | mapa, modelos, historia y audio | igual que en PC |
| Rehacer jugabilidad | nada | todo | todo | todo |

Epic marca la exportación web de la 5.9 como experimental: sin Nanite, sombras virtuales ni trazado de rayos por hardware;
usa el renderizador de móvil, y solo la plantilla vacía de tercera persona son 26 MB comprimidos de programa.
El juego actual entero baja unos 13 MB hasta poder pulsar «Jugar» (medido el 2026-12-24, contando compresión gzip).

## Propuesta
1. **El juego sigue en la web con Three.js** y sube de nivel por partes. Es la esencia: un enlace por WhatsApp y a jugar.
2. **«Valdeiglesias Next»: Unreal 5.9 para PC**, en otro repositorio, empezando por **una sola calle** (Plaza Real y Corredera).
   Se generan desde los mismos datos: `data.json` (edificios, alturas, árboles, relieve) e `historia/*.yaml`.
3. **Babylon se congela**, sin borrarlo. Su código del mapa en TypeScript sirve de referencia para exportar a Unreal.

## Cuándo seguir y cuándo parar
Seguir con Unreal solo si la calle de prueba, en el PC de uno de los tres, va a 60 fps a 1080p, se reconoce el pueblo a primera vista,
se puede andar, conducir y hablar con un vecino, y el mapa se genera con un script (no colocado a mano). Si falla, se queda como vídeo y el juego web no pierde nada.

## Falta saber
- Qué PC y tarjeta gráfica tiene cada uno, y si alguien quiere aprender Unreal.
- Si el objetivo es enseñarlo, jugar con amigos o publicarlo (cambia la parte de marcas y personas reales).

Fuentes: [notas de Unreal 5.9](https://dev.epicgames.com/documentation/en-us/unreal-engine/unreal-engine-5-9-release-notes) ·
[empaquetar para web](https://dev.epicgames.com/documentation/en-us/unreal-engine/packaging-your-project-for-webassembly)
