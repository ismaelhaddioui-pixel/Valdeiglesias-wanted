# 2026-12-25 · Monte, robo de coches, quedadas y móviles justos

**Quién:** el hermano de Ismael + Claude · **Rama/PR:** `valdeiglesias-next` (sin subir: GitHub da 403) · **Estado:** hecho, falta probarlo en los dos móviles

## Qué se quería
Que vaya fluido en un Honor X6 y se vea mejor en un Pixel; robar coches con interfaz y puertas de verdad; cochazos con sonido;
salir por los caminos con el jeep y la moto; subir a Canto el Guarro y a La Rastraera, quedar allí con los amigos y fumar.

## Qué está hecho y comprobado
Todo medido en un contenedor **sin gráfica real**: cuentan las órdenes de dibujo y los triángulos, no los fotogramas del móvil.
- **Calidad por equipo** (`next/equipo.js`): el Honor empieza en Mínima, a 30 fijos; el Pixel, en Media con sombras.
- **Coste por fotograma**, versión anterior en Baja → esta en Mínima: pueblo 251 → 206 órdenes y 432 → 280 mil triángulos;
  en coche 323 → 175 y 471 → 204 mil; monte 266 → 114 y 303 → 130 mil.
- **Robo** (`next/robo.js`): 24 coches, 2 patrullas, motos, patinete y camión; 0 fotogramas atravesando la chapa.
- **Motores** (`next/motor.js`): grabada la salida del juego, sin saturar; en móvil se suben los medios porque el altavoz no da graves.
- **Monte** (`next/campo.js`, `next/parche.js`): 133 caminos y 43 km de OpenStreetMap. Las ruedas ya tocan el suelo (antes, hasta 1 m de error).
- **Sitios y quedadas** (`next/lugares.js`): La Rastraera (con tobogán), Canto el Guarro y Las Lanchas. Se queda desde la lista de colegas del móvil del juego.
- Pruebas nuevas en `tests/next-mundo.test.ts`. Lint, tipos, 114 pruebas, compilación y las tres pruebas de humo pasan.
- En el móvil los amigos van contigo en el coche, pero no se les ve dentro (se ahorra ahí).

## Qué falta, en orden
1. Probarlo en el Honor y en el Pixel y apuntar los fotogramas por segundo.
2. Que alguien del pueblo diga dónde está exactamente la piedra de La Rastraera (ahora está en un hueco junto a la calle Lanchas).
3. Subir la rama y abrir el PR cuando haya permiso de escritura.

## Decisiones de la persona
- Coches parecidos a los reales, nunca copias con marca. Los Baviera se inspiran en esa clase de coche; no son calcos.

## Cuidado con
- El suelo fino usa el color de vértice 0 para saber que no debe hundirse; `tijera.js` se salta la malla llamada `parche`.
- La altura del juego (`hgt`) es una curva; la malla del terreno, rectas de 24 m. Lo que se apoye lejos del parche puede flotar un poco.
- Las distancias de `tijera.js` en Mínima dependen del tamaño del trozo (44 m): si se cambia uno, medir el otro.
