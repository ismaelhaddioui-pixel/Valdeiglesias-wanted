# 2026-12-25 · Comarca, bandas, monasterio y noche de los muertos

**Quién:** el hermano de Ismael + Claude · **Rama/PR:** `valdeiglesias-next` (sin subir: falta permiso de escritura) · **Estado:** hecho; falta jugarlo en móviles

## Qué se quería
Bandas (San Martín contra Pelayos), carretera real a Pelayos, mansión, lanchas, tren, base, central, incendio, helicóptero por piezas y trucos. Después:
buceo, monasterio, siete ermitas, noche de Halloween, caminos y derrapes, miradores, central por dentro, efectos, 25.000 € y mecánico.

## Qué está hecho y comprobado
Todo en un contenedor sin gráfica real.
- Los 11 capítulos y los 6 encargos, de principio a fin **con un robot que se teletransporta y tumba enemigos**. No equivale a jugarlos a mano.
- Monasterio, ermitas, cripta, buceo, central y miradores: recorridos y con fotos. El puzle abre la tumba; se superan oleadas y se guarda el récord.
- Salidas de los seis interiores, 25 trucos, grúa, reparación, coche de desguace y derrape con premio.
- `vitest` 131 pasan y 11 se saltan (piden emulador), tipos, estilo, `build` y humo normal, móvil y Next: bien. `?comarca=0`: arranca.
- Mínima, órdenes y triángulos: plaza 150 y 232 mil; monasterio 56 y 71 mil; mirador 80 y 201 mil; Pelayos 77 y 79 mil; interiores menos de 15 y 15 mil.

## Fallos encontrados y arreglados
- Obstáculos sin altura: un avión a 130 m chocaba con «nada». Por encima de 75 m ya no se mira.
- Entrar en un interior desde un vehículo rompía el sonido y apagaba Next.
- La cámara atravesaba las paredes de los interiores nuevos. La vía del tren cortaba el monasterio.

## Qué falta, en orden
1. Jugarlo en el Honor y en el Pixel y apuntar los FPS. Es lo único que dice si va fluido.
2. Permiso de escritura de Ismael para subir la rama y abrir el PR en borrador. Said: desplegar las reglas del online.
3. Jugar a mano: amerizaje y descarga de agua, misiles, botones táctiles de aeronaves y buceo, escalada, persecuciones y tiros en lancha.
4. Afinar: mansión y su pavimento muy blancos, roca de escalada tosca, hierba dentro de El Cubil.

## Decisiones de la persona pendientes
Nombres de bandas, alias del DJ y del contrabandista, qué monasterio es el que «sí estaba en pie», si vale contar San Martín de Tours como séptima ermita, y el sitio exacto de la del Rosario.

## Cuidado con
- No meter marcas ni recursos de otros juegos: coches con nombre inventado, zombis propios.
- Central, base, búnker, cripta y tramo del Cofio son inventados; que el juego no los venda como historia real.
