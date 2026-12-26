# Proyectos de GTA: qué aprender y qué no tocar

Consultado el 2026-12-24. Es una selección de los principales, no todos los forks: de re3 llegó a haber más de 200, casi todos copias.

| Proyecto | Qué es | Qué nos sirve | ¿Usar su código? |
| --- | --- | --- | --- |
| [re3 / reVC](https://torrentfreak.com/?p=209779) | GTA III y Vice City reconstruidos desde el ejecutable | La idea de cargar la ciudad por zonas | **No.** Retirado de GitHub por Take-Two en 2021 |
| [gta-reversed](https://github.com/gta-reversed/gta-reversed) | San Andreas, con un 50-60 % reconstruido según sus autores | Cómo se reparten tráfico, peatones y policía | **No.** Sale del juego original |
| [OpenRW](https://github.com/rwengine/openrw) | Motor de GTA III reescrito (GPL-3) | Separar motor, datos y misiones | No: la GPL obligaría a publicar igual lo nuestro, y pide el juego original |
| [Vice City en el navegador](https://80.lv/articles/take-two-takes-down-browser-version-of-gta-vice-city-with-dmca-request) | reVC pasado a WebAssembly | Demuestra que un mundo abierto cabe en una pestaña | **No.** Retirado en diciembre de 2025 |
| [GTA V en el navegador](https://www.tomshardware.com/video-games/pc-gaming/gta-v-playable-in-browser-immediately-nuked-unofficial-webassembly-port-built-with-ai-gets-taken-down-within-hours-of-going-live) | Port con IA, octubre de 2026 | Lo rápido que desaparece | **No.** Duró horas |
| [Multi Theft Auto](https://github.com/multitheftauto/mtasa-blue) y [FiveM](https://github.com/citizenfx/fivem) | Multijugador sobre los GTA | Que cada modo de juego sea un paquete aparte | No hace falta |
| [Sketchbook](https://github.com/swift502/Sketchbook) (MIT, archivado) | Personaje y coches en Three.js | Estados del personaje, subir y bajar del coche | Sí, citándolo; ya está en `CREDITOS.md` |
| [racing-game](https://github.com/pmndrs/racing-game) | Carreras en Three.js | Ajustes de suspensión | Sí, según `CREDITOS.md` es MIT; ya se usó de referencia |
| [Blosm](https://github.com/vvoovv/blosm) | OpenStreetMap a Blender | Llevar el pueblo a Unreal | Como herramienta; mirar su licencia antes |

## Conclusión
Nuestra ventaja es que **todo es propio o libre**. Copiar de un GTA la tiraría por la borda. De ellos se copian las ideas:
1. Cargar por zonas según te mueves, no todo al principio.
2. Misiones como datos: ya se empezó con `historia/`.
3. Un «director» que reparta tráfico, gente y policía según lo que pasa.

El pleito de re3 se cerró en 2023 para los cuatro demandados con nombre, con
[condiciones que no son públicas](https://torrentfreak.com/take-two-dismisses-claims-against-lead-defendants-in-gta-mods-lawsuit-230405/): no hay sentencia que diga que aquello fuera legal.
