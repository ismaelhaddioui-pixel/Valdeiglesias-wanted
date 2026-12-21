# Créditos y licencias

Todo lo que usa el juego es gratuito y de licencia libre. Antes de añadir código, modelos, texturas o
sonidos de otra persona, comprueba su licencia (MIT, Apache, CC0, CC BY…) y apúntalo aquí.

## Datos del pueblo
- Calles: © colaboradores de OpenStreetMap, licencia ODbL (https://www.openstreetmap.org/copyright).
- Edificios y número de plantas: Dirección General del Catastro, servicio INSPIRE de edificios
  (municipio 28133). Uso libre citando la fuente.
- Relieve: MDT25 © Instituto Geográfico Nacional (IGN/CNIG), licencia CC BY 4.0 (scne.es).

## Motor y librerías
- Babylon.js 9 (`@babylonjs/core`, `@babylonjs/gui`): Apache 2.0.
- Yuka 0.7.8 (movimiento del tráfico y los peatones): MIT, © Mugen87.
- Havok Physics para la web (`@babylonjs/havok`): MIT.
- Firebase JS SDK: Apache 2.0.
- Three.js r128 (`lib/three.min.js`, juego actual): MIT.

## Ideas y referencias
- Coches (`src/game/vehicle.ts`): algoritmo de "vehículo de rayos" (RaycastVehicle de Bullet / cannon-es, MIT),
  reescrito para Havok. Valores de partida tomados de pmndrs/racing-game (MIT, © Poimandres) y ajustados con pruebas.
- Sketchbook (swift502, MIT): referencia para subir y bajar del coche y la cámara de conducción (sin copiar código).
- Cámara que no atraviesa paredes y paso de física fijo: técnicas estándar de juegos en tercera persona.
