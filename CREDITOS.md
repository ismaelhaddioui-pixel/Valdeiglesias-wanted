# Créditos de recursos externos

Todo lo que viene de fuera es gratis y de uso libre.

## Personas (MakeHuman CC0 + animaciones de Quaternius CC0)

- Cuerpos, ropa, pelo, cejas y texturas de piel: recursos de sistema de MakeHuman (`makehuman_system_assets`), licencia CC0 1.0,
  montados con el complemento MPFB 2 para Blender (el programa es GPL; lo que genera es nuestro). Están en `gente/` y `gente/piel/`.
  Se quitó el logotipo de MakeHuman de tres camisetas.
- Animaciones: «Universal Animation Library» 1 y 2 de Quaternius (https://quaternius.com), licencia CC0 1.0,
  pasadas al esqueleto de MakeHuman y metidas dentro de cada personaje (andar, correr, conducir, sentarse, pelea, pistola...).

## Música (Tanner Helland, CC BY)

- Las pistas de `music/` son de Tanner Helland (https://tannerhelland.com), licencia CC BY: hay que nombrar al autor.
  El juego lo pone en pantalla al cambiar de canción.

## Letras (OFL)

- Barlow Condensed (Jeremy Tribby) y DM Serif Text (Colophon Foundry), SIL Open Font License 1.1, en `fuentes/` (solo letras latinas).

- `lib/recast-navigation-*-0.44.0.*` y `lib/recast-navigation-0.44.0.wasm`: recast-navigation-js 0.44.0 (Isaac Mason, licencia MIT), que lleva
  Recast & Detour (Mikko Mononen, licencia zlib, https://github.com/recastnavigation/recastnavigation). Copiados de npm; solo se cambió la ruta del `.wasm` y la del import.
- `lib/jolt-physics-1.1.2.js` y `lib/jolt-physics-1.1.2.wasm`: JoltPhysics.js 1.1.2 (Jorrit Rouwe, licencia MIT, https://github.com/jrouwe/JoltPhysics.js). Copiado de npm; solo se cambió el nombre del `.wasm`.
- `lib/three-r188b.min.js`: Three.js r188 con GLTFLoader, MeshoptDecoder (meshoptimizer) y SkeletonUtils (licencia MIT), empaquetado con `npm run vendor:three`.

## Modelos de Said (propios)
- `coches/said/`: Policía Local (europea y blanca y negra), deportivo negro, 4x4 de camuflaje, moto de campo, moto deportiva
  y patinete eléctrico. Son de Said (los subió él al repo). Comprimidos con gltf-transform (texturas a 1024/512/256 px, malla al 60 %).

## Coches de la calle (Rally Cars Low Poly, CC0)
- «Rally Cars Low Poly 3D Models» de Kayque Rotondo, licencia CC0 1.0 (ver `coches/calle/LICENSE-rally-cars.txt`).
  Son los 12 coches del tráfico (`coches/calle/street_*.glb`); el juego junta sus texturas en una sola al cargarlos.

## Coches (Kenney, CC0)

- «Car Kit» de Kenney (https://kenney.nl/assets/car-kit), licencia CC0 1.0. Están en `coches/`.
  Cada modelo se pasó a una sola malla con el color en los vértices (como los coches que ya tenía el juego)
  y se marcó la chapa para pintarla del color de cada coche.

## Edificios reales

- Plantas y número de plantas: Dirección General del Catastro (INSPIRE, municipio 28133), en `data.json` → `cat`.
  Reutilización libre citando la fuente.

## Texturas de foto (Poly Haven, CC0)

- https://polyhaven.com, licencia CC0 1.0. Están en `tex/` (WebP, 1024 px): adoquín, revoco, granito, ladrillo,
  teja, asfalto, acera, tierra y hierba. Se dibujan dentro de las texturas que ya tenía el juego.
  El granito es «old_stone_wall» de Charlotte Baglioni (mampostería, algo desaturada).

## Materiales de Next (Poly Haven, CC0)

- https://polyhaven.com, licencia CC0 1.0, en `next/materiales/` (color y relieve, 1024 px): white_plaster_rough_01, cobblestone_floor_08 y
  asphalt_04 (Rob Tuytel), old_stone_wall y leafy_grass (Charlotte Baglioni), brick_wall_006 (Jan Burghardt), clay_roof_tiles_02 (Amal Kumar)
  y stadium_limestone_gravel_floor.

## Horizonte de la sierra (IGN/CNIG MDT25 y MDT200)

- `next/pueblo/horizonte.webp` se calcula con los modelos del terreno del Instituto Geográfico Nacional (servicio WCS), licencia CC BY 4.0.

## Leer la historia (js-yaml, MIT)

- `lib/js-yaml.min.js`: js-yaml 4.3.3 de Vitaly Puzrin, licencia MIT. Lee los archivos `historia/*.yaml`.

## Iconos (Lucide, ISC)

- https://lucide.dev, licencia ISC (libre, también para uso comercial). Solo los iconos que usa el juego, en `lib/iconos.js`.

## Árboles (EZ-Tree, MIT)

- Generados con EZ-Tree de Daniel Greenheck (https://github.com/dgreenheck/ez-tree, licencia MIT), presets
  roble, fresno y pino, aligerados. Cortezas de Poly Haven y TextureCan (CC0). Están en `arboles/`.

## Posición de los árboles (PNOA, IGN)

- Detectados en la ortofoto PNOA máxima actualidad, © Instituto Geográfico Nacional (scne.es), licencia CC-BY 4.0.
  Se guardan en `data.json` (`trees`: x, z y radio de copa en decímetros).

## Relieve (IGN/CNIG MDT25)

- Modelo digital del terreno de 25 m obtenido del servicio WCS del Centro Nacional de Información Geográfica,
  EPSG:25830, alturas ortométricas, licencia CC BY 4.0. Se guarda como raster de 480 × 440 muestras en `data.json`.

## Color de las fachadas (Catastro)

- Sacado de las fotos de fachada de la Sede Electrónica del Catastro (servicio público gratuito): solo se guarda
  un color por edificio en `data.json` (`catCol`), no las fotos.

## Motor nuevo de pruebas (`motor.html`, Babylon.js)

- Babylon.js 9 (`@babylonjs/core`, `@babylonjs/gui`): Apache 2.0.
- Havok Physics para la web (`@babylonjs/havok`): MIT.
- Yuka 0.7.8 (movimiento del tráfico y los peatones): MIT, © Mugen87.
- Firebase JS SDK (solo para las pruebas de las reglas): Apache 2.0.
- Coches (`src/game/vehicle.ts`): algoritmo de "vehículo de rayos" (RaycastVehicle de Bullet / cannon-es, MIT),
  reescrito para Havok. Valores de partida tomados de pmndrs/racing-game (MIT, © Poimandres) y ajustados con pruebas.
- Sketchbook (swift502, MIT): referencia para subir y bajar del coche y la cámara de conducción (sin copiar código).

## Radios de internet (bloque 37)
Las emisoras de Trap, Rap de EEUU, Reggaetón, Afro y Techno son radios reales que se escuchan en directo desde sus propios servidores (Radio Record, Hot 97, Hot 107.9, Powerhitz, LOS40, Latina, Afrobeat N1 FM, bigFM, Trap Radio, 24Dubstep.pl, SomaFM). No se guarda ni se copia nada en el repo.

## Valdeiglesias Next (`next.html`, carpeta `next/`)
- **Vecinos** (`next/gente/`): Microsoft Rocketbox Avatar Library, © 2020 Microsoft, licencia MIT (texto completo en `next/gente/LICENCIA.txt`).
  Son avatares genéricos, no personas del pueblo. Cambiados: esqueleto adaptado al del juego, texturas reducidas y comprimidas. Se mueven con las animaciones de Quaternius (CC0) que ya usaba el juego.
- **Suelos y tejados** (`next/pueblo/`): ortofoto PNOA máxima actualidad, © Instituto Geográfico Nacional (scne.es), licencia CC BY 4.0. Recortada, reducida y con el color ajustado al dibujar.
- **Coches** (`next/coches/`): modelos de DanielZhabotinsky, licencia CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), obtenidos de Sketchfab a través de Objaverse. Son diseños genéricos con marcas inventadas.
  Cambiados: girados, escalados, unidos en una sola textura, con la chapa en blanco para poder pintarla y con tres niveles de detalle (`scripts/next-coches.mjs`). Originales:
  - Ace '11: https://sketchfab.com/3d-models/055ff8a21b8d4d279debca089e2fafcd
  - Asti Stradale '89: https://sketchfab.com/3d-models/97b15b067111443ebe05840137b49c65
  - Compact '07: https://sketchfab.com/3d-models/25c6874d173a4f6ca63e150bbd505686
  - Conquer '89 Pickup: https://sketchfab.com/3d-models/6c48c94be8974dc7a5932f697c0ba68f
  - French delivery van: https://sketchfab.com/3d-models/a350a422d200485ea57778dc42139edc
  - Kiri '10: https://sketchfab.com/3d-models/7fd6e15785fa4aa9bfd6e31eb7c97ba6
  - Kiri '86: https://sketchfab.com/3d-models/5c17c582ef9549798f694b660feea42a
  - Lasley '67: https://sketchfab.com/3d-models/1269720ec7b84c899eac77c1d325141e
  - LCT 3000 '95: https://sketchfab.com/3d-models/663a0953c038434a918cb85725c88ffa
  - Libeccio V6 '91: https://sketchfab.com/3d-models/2e14302c06b546b0821af441da718b68
  - Milano '95: https://sketchfab.com/3d-models/122a22d210234596ad23623588d0d166
  - Riverside '88: https://sketchfab.com/3d-models/8509a7f82665442592627940b7a1cfab
  - Roadster '00: https://sketchfab.com/3d-models/82fd2008ce304df688ec4dfcd42d41ce
  - Saba V12 '95: https://sketchfab.com/3d-models/3ab977050c334c13b6abb5de078b4957
  - Sigil '07: https://sketchfab.com/3d-models/22abe5284d4c4b55920b8462eb24a8c1
  - Urban '10: https://sketchfab.com/3d-models/2866efdfa943484391ef8313768e074d
  - Bokaroo '67: https://sketchfab.com/3d-models/22015d1863d6455aa31cfd738b972c50
  - Eugene MK6 '65: https://sketchfab.com/3d-models/22732575b0644cc9b65cf21857288189
  - Exterminator '00: https://sketchfab.com/3d-models/857f048c4bbb40b4be4fb0b765a52116
  - Lightbody Lifted '85: https://sketchfab.com/3d-models/67beae18c3d24be68f9c8f0ec382d8e3
- De otros autores, también CC BY 4.0 y modificados (sin insignias, puertas separadas, menos caras y colores propios):
  - «Gourami - Luxury Saloon», de ministephen (en el juego, Gourami L): https://sketchfab.com/3d-models/bf29aca039c447ab913608e3f6818875
  - «SHC MC Free Promotion Car», de denniswoo1993 (en el juego, Baviera S2 y Baviera S3): https://sketchfab.com/3d-models/cfaabdec76a74b68a48ba5657b6d9aee
  - «Lowpoly Generic SUV», de mk2design (en el juego, Baviera XT): https://sketchfab.com/3d-models/edc994ad28ed438cb365c0e0389ac177
  - «Lowpoly Car Mercedes G-Class Lookalike», de DemuriaGT (en el juego, Titán G63): https://sketchfab.com/3d-models/aa1a732d4fdc44e0a20cee312a929d77
  - «2006 Subaru Impreza WRX STI», de iammoney45 (en el juego, Pléyade STR): https://sketchfab.com/3d-models/d2a7a11fec074476a797fec81ac4b0e8
  - «Volkswagen Golf GTI», de giuffridamassimino (en el juego, Pádel GTR): https://sketchfab.com/3d-models/d576cd566ab74a37bfb4168c5348c21a
  - «Nissan Skyline R34 GT-R», de Lexyc16 (en el juego, Horizonte R4): https://sketchfab.com/3d-models/ff8fb2251dfa4bb9979e7022c5a6666c
  - «Lowpoly Abflug Supra S900 - No Textures», de barbo-autos (en el juego, Zaeta 3.0 Biturbo): https://sketchfab.com/3d-models/7790a19087044732b96ef34369ac8f21
  Las marcas de los títulos son de sus dueños: el juego no las usa ni está relacionado con ellas.
- **Muebles de las casas** (`next/muebles.glb` y `next/muebles.webp`): 26 modelos de Poly Haven (https://polyhaven.com/models), licencia CC0. Cambiados: menos caras y todas las texturas en una sola lámina (`scripts/next-muebles.mjs`).
- **Golpes, gestos y movimientos nuevos** (`next/gente/clips.glb`): Universal Animation Library 1 y 2 (versión Standard) de Quaternius, CC0. https://opengameart.org/content/universal-animation-library y https://opengameart.org/content/universal-animation-library-2
  Cambiados: pasados al esqueleto del juego (`scripts/next-clips.mjs`). Las dos patadas están montadas a mano para este juego.
- **Ambiente y efectos** (`next/sonido/`): grabaciones de Joseph SARDIN, BigSoundBank.com, licencia CC0 (https://bigsoundbank.com/licenses.html). Cambiadas: recortadas, niveladas y hechas bucle.
  Páginas: `https://bigsoundbank.com/sound-sNNNN.html` con 1347 (gente), 3542 (terraza), 3572 (golondrinas), 0097 (campo), 1020 (grillos), 3002 (chicharras), 0659 (viento), 1081 (fuente), 0370 (niños), 0830 (campana), 0916 y 2352 (perros), 0840 (aleteo), 0283 (gallo), 0533 (moto), 0514, 1253 y 0510 (pasos), 0675, 0676 y 0677 (coche a varias velocidades), 0967 (diésel), 0189 (arranque), 0243 (latido) y 3099 (rodadura).
  La cola de la campana está alargada con sus propios tonos.
- **Motores, golpes y roces de los coches** (`next/sonido/m-*.mp3` y `g-coche.mp3`): grabaciones reales de Freesound, todas con licencia CC0 1.0 (comprobada página por página). Cambiadas: puestas a revoluciones fijas en cuatro alturas por motor, limpiadas, reforzadas en graves y unidas en una pista por motor.
  Páginas `https://freesound.org/s/NNNNNN/`: 496171 (editboy23), 457560 (florianreichelt), 669623 (TheLittleCrow), 333320 (producerdan), 213665 (Ears68), 861293 (Mihacappy), 173005 (ninebilly), 273334 (ulose2piranha), 448217 (Evilmikie), 141240 (lovretta), 55727 (mharo), 71739 (audible-edge), 797835 y 789388 (modusmogulus), 659544 (EwanPenman11), 237375 (squareal), 592388 (magnuswaker), 183654 (dezoris), 578059 (Joe.L85), 724077 (brucehep), 177863 (Dredile), 345413 (Artmasterrich), 807437 (Logicogonist), 396688 (dbspin), 205126 (Danwardvs), 677160 (serøutōnin--deprivəd), 363168 (SamsterBirdies), 634884 (harrisonlace), 148840 (cedarstudios), 319214 (worthahep88), 318964 (GryffDavid), 732089 (GammaGool), 456434 (J0ck0) y 579623 (BaDoink).
- **Armas** (`next/sonido/g-armas.mp3`): «The Free Firearm Sound Library», CC0 (https://opengameart.org/content/the-free-firearm-sound-library), y casquillos, cerrojos y rebotes de la lista anterior. Cambiadas: chasquido, cuerpo y cola mezclados de nuevo y unidas en una pista.
- **Música al pasear** (`next/sonido/paseo1.mp3` y `paseo2.mp3`): «Sunset Plains» de MrAmogus (https://opengameart.org/content/sunset-plains) y «Love Song» instrumental de iftx1722 (https://opengameart.org/content/love-song-instrumental), las dos CC0. Recortadas y a menor volumen.
- Ni el código, ni los modelos, ni las texturas de GTA IV, de sus mods o de Fortnite: solo se han leído artículos y documentación pública para saber qué efectos merecían la pena.

## Caminos de tierra y parajes (OpenStreetMap)

- `next/caminos.json` y los sitios Canto el Guarro y Camino Lanchas Pino: © colaboradores de OpenStreetMap, licencia ODbL
  (https://www.openstreetmap.org/copyright). Se genera con `scripts/next-caminos.py`.
- La Rastraera (la lancha-tobogán de la calle Lanchas): dato del Ayuntamiento de San Martín de Valdeiglesias, sin copiar imágenes:
  https://www.sanmartindevaldeiglesias.es/wp-content/uploads/noticias-anteriores/1392f_lanchas.pdf

## La comarca, el monasterio y las ermitas (25-12-2026)

- Terreno, carreteras, pistas, edificios de Pelayos y embalse: © colaboradores de OpenStreetMap (ODbL) y MDT25 / PNOA © Instituto Geográfico Nacional (CC BY 4.0).
- Monasterio de Santa María la Real de Valdeiglesias: hechos y medidas leídos, sin copiar planos ni fotos, en
  https://www.comunidad.madrid/patrimonio-cultural/monasterio-santa-maria-real-valdeiglesias ,
  https://www.comunidad.madrid/patrimonio-cultural/restauracion-refectorio-monasterio-santa-maria-real-valdeiglesias y
  https://www.asociaciones.hispanianostra.org/wp-content/uploads/2024/07/AlfonsoSegovia.MonasterioValdeiglesias.pdf .
  Solo el refectorio (14,8 × 8,8 m) usa una medida publicada; el resto de la planta es aproximado y la cripta es inventada.
- Ermitas y la ermita vieja bajo el pantano: https://www.miradormadrid.com/seis-ermitas-san-martin-de-valdeiglesias/ y
  https://todosobremadrid.com/que-hacer/ermita-de-nuestra-senora-de-la-nueva/ . La del Rosario está puesta de forma aproximada.
- Ferrocarril del Alberche: https://todosobremadrid.com/que-hacer/via-verde-del-rio-alberche/ . El tramo del Cofio es inventado.
- Romería: https://www.sanmartindevaldeiglesias.es/wp-content/uploads/noticias-anteriores/1185_romeria.pdf
- Central nuclear, base militar, búnker, mansión y Anillo del Eifel: inventados para el juego.

## Letras de la interfaz de Next
- **UnifrakturCook** (`fuentes/gotica.woff2`), de j. 'mach' wust sobre un trabajo de Peter Wiegel. Licencia SIL Open Font License 1.1. <https://fonts.google.com/specimen/UnifrakturCook>
- **Anton** (`fuentes/anton.woff2`), de Vernon Adams y The Anton Project Authors. Licencia SIL Open Font License 1.1. <https://fonts.google.com/specimen/Anton>
