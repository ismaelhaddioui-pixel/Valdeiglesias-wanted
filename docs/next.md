# Valdeiglesias Next

El mismo juego con más imagen, física, vecinos y pueblo real. Se abre en `/next.html`.
`index.html` no cambia. `game.js` sí, desde el 25-12-2026: ver «Qué cambia también en el juego normal».
Misiones, partida guardada y controles son los de siempre. **O** abre los ajustes y **T** compara con el juego normal.

## Cómo está montado
`next.html` carga `index.html` y añade `next/main.js`, que se engancha a `renderer.render`. Si algo falla, se apaga solo y sigue el juego normal.

| Archivo | Qué hace |
|---|---|
| `imagen.js` | Luz HDR, reflejos en mojado, sombras de contacto, bruma, rayos de sol, desenfoque, color |
| `luces.js` | Farolas, faros, frenos y sirenas que alumbran |
| `coches.js`, `cuerpos.js`, `fisica.js` | Suspensión, inercia, abolladuras y caídas con peso |
| `gente.js` | Cambia el cuerpo de cada persona por el avatar que más se le parece |
| `pueblo.js` | Ortofoto oficial y materiales escaneados con relieve en suelos, fachadas y tejados; ventanas con hueco, visillo y habitación |
| `cielo.js` | Nubes y horizonte real (Guisando, Gredos y Guadarrama) |
| `hierba.js` | Hierba en 3D donde la ortofoto es verde (calidad media y alta) |
| `panel.js` | Ajustes, niveles de calidad y comparación |
| `calle.js` | Sombra de contacto (móvil), contenedores con forma, coches de calle con el color del juego, pies a la altura del suelo |
| `tejados.js`, `foto.js` | Tejado a dos aguas con alero, hastial y chimenea en las casas del Catastro que en la ortofoto son de teja |
| `detalle.js` | Bordillos, farolas de forja, bancos, papeleras, macetas, bolardos, bajantes, cables, contadores y antenas, solo cerca de la cámara |
| `tijera.js` | Reparte las mallas enormes en cuadros y pinta solo los que se ven |
| `poda.js` | Deja de dibujar lo que ocuparía menos de unos píxeles (de 1.786 mallas a la vista, unas 950) |
| `ritmo.js` | Resolución y distancia de dibujado que bajan o suben solas, en móvil y en ordenador |
| `suelo.js` | Altura del suelo que se ve, para que nadie tenga los pies enterrados |
| `ajuar.js`, `vida.js` | Terrazas en la puerta de los bares, banderines, ropa tendida, geranios, motos; clientes, corrillos, gente al teléfono, palomas, golondrinas y hojas |
| `sonido.js` | Ambiente según hora y sitio, campanadas, pasos, motor con seis marchas, coches que pasan y música suave al andar |
| `ladera.js`, `skate.js`, `mandos.js`, `ajenos.js` | Traje de alas, bola gigante, monopatín y skatepark; sus botones, y cómo se ven en los amigos |
| `app/` | Manifiesto y service worker para instalarlo, también en iPhone (`docs/iphone.md`) |
| `hud.js` | Iconos translúcidos en los botones y datos que solo salen cuando cambian |
| `vista.js` | Desde dónde se mira: al hombro al apuntar, mira del rifle de precisión y primera persona en todo (tecla C o botón del ojo). También a qué da la bala (`rayo`) |
| `../presenta/` | Página de presentación con descargas. Ver el final de este documento |
| `interfaz.css` | Portada y avisos en pantallas pequeñas |

Para rehacer los recursos: `scripts/next-gente.mjs`, `npm run modelos -- next/gente/*.glb` `scripts/next-texturas.py` y `scripts/next-horizonte.py`.

**Jugar desde un enlace:** `npm run next:navegador` monta `web-next/`, una carpeta que funciona en cualquier alojamiento de archivos, sin instalar nada.

## Coches, taller, carreras, peleas y cine (25-12)
| Archivo | Qué hace |
|---|---|
| `next/flota.js` | Cambia la carrocería de los coches civiles por 16 modelos con ruedas, volante, luces, interior y puerta. Anima subir, robar y bajar. `c.nxF` guarda la malla y el material originales. |
| `next/taller.js` | Personalización (`PIEZAS`, `precio`, `mejora`) y nitro. Se guarda en `S.cars[id].mods.nx`; un coche sin dueño pierde lo montado. |
| `next/carreras.js` | Tres circuitos por calles reales con tres rivales. `traza()` suaviza la ruta y calcula la velocidad de cada curva. |
| `next/pelea.js` | Gimnasio, saco, combates e historia de cinco capítulos. `GOLPES` lleva el segundo de impacto medido en cada animación. Guardado en `vw_next_gym`. |
| `next/charla.js` | Cámara y gestos al hablar, y conversación con cualquier peatón. |
| `next/escenas.js` | Escena al llegar a pie a un monumento por primera vez. |

- **Animaciones sueltas:** `g.userData.accion = { n, v, t, a, bucle, queda }` manda sobre la postura. Lo lee `skinPose` en `game.js`, solo con Next.
- **Ganchos en `game.js`:** `montar()` y `echar()` (antes dentro de `enterExit`), `player.ocupado` (congela al jugador), `c.nxF.geo0` al identificar un coche y `nx` en los coches del concesionario.
- **Ojo:** el juego esconde por distancia los grupos de la escena según su `position`. Un grupo nuevo tiene que colocarse en su sitio, no en el origen.
- **Controles nuevos:** nitro, Mayús izquierda. Pelea: J, K, L, U, I, Espacio (guardia) y Mayús (esquiva). En el móvil, botones en pantalla.
- **Rehacer recursos:** `node scripts/next-coches.mjs <carpeta de glb>` y `node scripts/next-clips.mjs <ual1.glb> <ual2.glb>`.
- **Datos históricos:** <https://www.visitmadrid.es/en/where-to-go/towns-of-madrid/san-martin-valdeiglesias> · <https://www.comunidad.madrid/patrimonio-cultural/monasterio-santa-maria-real-valdeiglesias>
- **Sin hacer:** policía, camiones y motos siguen con su modelo de siempre; los conductores solo se ven dentro del coche en ordenador; las carreras no se han jugado enteras con mando o teclado, solo recorridas por una prueba automática.

## Fluidez, conducción, sonido, calle e interfaz (25-12, segunda tanda)
- **Fluidez.** Órdenes de dibujo por fotograma (plaza, Corredera, casco): móvil 457–818 → 315–443; ordenador en medio 622–927, frente a 948–1.448 en alto antes. JS por fotograma en móvil conduciendo 5,9 → 3,7 ms. En ordenador se empieza en «medio». Sin tarjeta gráfica real aquí: los FPS de un equipo concreto siguen por medir.
- **Cámara lenta.** Con menos de 20 FPS el juego iba más despacio que el reloj; ahora reparte el tiempo que falta.
- **Conducción** (`conduce` en `fisica.js`): giro limitado por agarre, sin inercia de hielo, derrape solo con el freno de mano. Medido: deportivo 0-100 en 4,1 s, turismo 0-50 en 4,1 s, frenada 100-0 en 22 m. Se apaga en Ajustes › Conducción de Next.
- **Sonido.** Tres interruptores en los ajustes: ambiente y motores, música al pasear, radio al subir al coche. Si apagas la radio, no vuelve sola. Todo obedece al botón Sonido.
- **Calle.** 39 terrazas, 497 sillas y 47 corrillos colocados junto a locales que ya estaban en el juego. Se ocupan según la hora y la lluvia. El sitio exacto de cada mesa y los banderines son inventados.
- **Interfaz.** Vida y hambre bajo el minimapa; dinero, calle, arma y reputación salen al cambiar. En ordenador la fila de botones aparece al mover el ratón suelto.

## Monte, robo, quedadas y calidad por equipo (25-12, tercera tanda)

- **Calidad por equipo:** `equipo.js` mira la gráfica y elige Mínima, Baja o Media. Mínima pinta directo a pantalla, sin efectos y a 30 fijos. Es la idea de los «Device Profiles» de Unreal.
- **Menos que pintar:** `bosque.js` (árboles y rocas por cuña de cámara), `visibles.js` (lista corta de la escena) y `tijera.js` (trozos de 44 m en Mínima).
- **Robo:** `robo.js` lleva las fases (va, rompe, abre, entra, puente, monta) y la interfaz. La ruta y el puente son funciones puras con pruebas.
- **Motores:** `motor.js` calcula cada explosión del seis, V8, V12, diésel, mono y tetracilíndrico. No hay grabaciones de marcas.
- **Monte:** `campo.js` lee `caminos.json` (OpenStreetMap, `scripts/next-caminos.py`), hace un plano de distancias para el sombreado y para el agarre, y pone matorral y polvo. `parche.js` es el suelo fino bajo el jugador.
- **Quedadas:** `lugares.js` pone los sitios, sienta a la gente y lleva la cámara. `jinete.js` coloca las manos en el manillar.

## Casas, niveles, móvil del juego, amigos y app (25-12, cuarta tanda)

| Archivo | Qué hace |
|---|---|
| `next/progreso.js` | Puntos y niveles (`da`), y los datos nuevos de la partida (`nx()`, guardados en la clave `nx`). |
| `next/obra.js` | Terrenos, casas, muebles, cultivos y sus cuentas. Sin dibujar nada, para poder probarlo. |
| `next/piezas.js` | Cómo se ve cada cosa: paredes, piscinas, huerto y 26 muebles de Poly Haven repetidos por instancias. |
| `next/finca.js` | Comprar, entrar, usar cada cosa, música de casa y nivelar el terreno de las obras grandes. |
| `next/editor.js` | Modo obra al estilo de los Sims, con dedo o ratón. |
| `next/movil.js` | Las aplicaciones nuevas del móvil del juego. |
| `next/salas.js` | Salas de amigos por código: quedar, escribir y correr a la vez. |
| `android/` | La app: `web-next/` entero dentro de una pantalla completa. Ver `android/README.md`. |

- **Salas:** cada jugador escribe solo su ficha en `online/salas/{código}/j/{uid}`; nadie manda en la sala. La hora de salida sale del reloj del servidor. Lo que llega de otros se pinta siempre como texto.
- **Límite:** Firebase gratis admite 100 conexiones a la vez y cada jugador en sala usa unas dos.
- **Coches nuevos:** Pléyade STR (bóxer turbo), Pádel GTR (dos litros turbo) y Horizonte R4 (seis en línea). `SERIE`, en `flota.js`, quita el alerón de fábrica al montar otro.
- **Carreras:** seis circuitos, con tres rivales o con amigos. `toma()` coloca la cámara de presentación por encima del suelo.

## La comarca, las bandas y la noche de los muertos (25-12, quinta tanda)

- **Datos de la comarca:** `comarca.js` (mundo 1:1 hasta Pelayos y la presa) y `comarca-previa.js` (explanadas `EXPL`). Con `?comarca=0` se juega el mapa corto y todo lo de fuera se apaga solo.
- **Obrador (`sitio.js`):** para añadir un sitio, `O.pon({ id, x, z, haz(k) })`; para un interior, `O.sala` y `O.salida`. No hace falta tocar `game.js`.
- **Historia:** `cronica.js` (11 capítulos, papeles y encargos), `guion.js` (piezas de misión), `alemania.js`, `incendio.js`, `tren.js` y `via.js`, `aereo.js`, `lancha.js`, `arsenal.js`.
- **Valle (`valle.js`):** monasterio, siete ermitas y miradores. **Muertos (`muertos.js`):** cuatro sellos, puzle y oleadas; `enOrden` y `oleada` tienen pruebas.
- **Buceo (`buceo.js`):** una sala con física y cámara propias; siete reliquias. **Reactor (`reactor.js`):** visita y sabotaje; todo inventado.
- **Derrapes (`deriva.js`)**, estado de los caminos (`campo.mal`, de 0 a 1), **mecánico (`mecanico.js`)**, fuegos y rayos (`fuegos.js`).
- **Trucos (`trucos.js`):** aplicación del móvil o tecleando la palabra. A los interiores se entra a pie: usa `apea()`.
- **Cuidado:** un error dentro de `antes()` apaga la capa Next entera. Muchos obstáculos del pueblo no llevan altura: lo que vuele tiene que mirar la suya antes de chocar.

## El móvil
- Nivel «bajo»: un solo pase de imagen, texturas `-m` de 512 y nada de `backdrop-filter`.
- Medido a 766×360, misma escena, antes y después: descarga hasta poder jugar 20,4 → 18,1 MB; texturas 294 → 224 MB; triángulos 547.000 → 257.000.
- Tras la tanda de la calle (25-12), en cuatro sitios del pueblo: 518 → 556, 496 → 546, 658 → 738 y 651 → 712 miles de triángulos por fotograma (entre un 7 y un 12 % más).
- **No** ha mejorado el tiempo de pintado sin tarjeta gráfica (317 y 335 ms, dentro del ruido): ahí manda el número de píxeles. Falta medir en un teléfono de verdad.

## De dónde salen las ideas (GTA IV en PC)
- Path tracing con RTX Remix: calles mojadas y luces dinámicas. <https://www.dsogaming.com/mods/grand-theft-auto-4-path-tracing-rtx-remix-mod-released/>
- FusionFix (GPL-3.0: solo ideas, nada de código): sombras de contacto, rayos de sol, bruma, autoexposición. <https://github.com/ThirteenAG/GTAIV.EFLC.FusionFix>
- Euphoria: cuerpos con peso. <https://gta.wiki/w/Euphoria>
- Coches con suspensión e inercia. <https://traxion.gg/how-grand-theft-auto-iv-broke-the-open-world-mould-for-vehicle-physics/>

## Qué se ha mirado de juegos grandes en el navegador (24-12-2026)
- **GTA Vice City (reVC):** el motor rehecho en C++ se compiló a WebAssembly y corre en una pestaña; pide los archivos del juego original y Take-Two retiró una versión por derechos. Vale la técnica (empezar con poca descarga y traer el resto jugando), no los recursos. <https://korben.info/en/revcdos-vice-city-in-a-browser-tab.html>
- **GTA IV:** LibertyRecomp traduce la versión de Xbox 360 a PC; está empezando y exige copia propia. No hay versión para navegador que hayamos encontrado. <https://github.com/OZORDI/LibertyRecomp>
- **GTA 6:** solo consolas; Rockstar no ha anunciado PC, así que no hay port ni código que estudiar. <https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-pc-release-date/>
- **Call of Duty:** no hay versión web oficial; hay listas de ports de aficionados sin comprobar. Lo cercano y abierto es Quake 3 en WebAssembly. <https://github.com/SubmitGame/awesome-decomp-games> · <https://github.com/lklacar/q3js>
- **Mundos abiertos hechos para la web:** habitaciones falsas tras cada ventana y materiales escaneados. Se ha tomado la idea y se ha escrito el código desde cero. <https://github.com/OmerGilboaPc/Spider-Man-Open-World-Game-AI-Opus-5.5> · <https://vault80.com/blog/demos/window-mapping/SKILL.md>

## Fidelidad con San Martín: qué se ha medido
- **Calles y edificios:** al dibujar los 5979 edificios del Catastro y las calles sobre la ortofoto, coinciden a simple vista en la zona revisada (centro, unos 280 × 240 m).
- **Relieve:** el del juego (25 m) frente al oficial de 5 m, en 1,6 × 1,6 km: 1,22 m de error medio (RMS), 2,46 m en el 95 % y 8,1 m el peor. En las calles, 1,00 m. El de 5 m viene en metros enteros, así que parte es redondeo.
- **Horizonte:** calculado con el modelo de elevaciones del IGN desde el centro del pueblo. El monte más alto a la vista queda al oeste, a 5,8 km y 6° sobre el horizonte. Es fijo: no cambia al moverse por el mapa.
- **Iglesia, castillo y plaza de toros:** salen ya de su planta del Catastro, la misma de `data.json` → `cat`, contrastada con la ortofoto. La iglesia lleva crucero, cabecera, cubierta de pizarra y torre; el castillo, patio abierto, tres torres redondas, torre del homenaje al noreste y barbacana.
- **Estimado, sin medida:** todas las alturas (salvo la barbacana, unos 4 m), las ventanas, las portadas, la puerta del castillo y el sitio exacto de la torre de la iglesia.
  Fuentes: <https://www.escapadarural.com/que-hacer/san-martin-de-valdeiglesias/castillo-de-la-coracera> · <https://todosobremadrid.com/que-hacer/iglesia-de-san-martin-obispo-de-san-martin-de-valdeiglesias/>
- **Carrefour:** en la ortofoto la nave está al noroeste de donde la pone el juego, que cae en el aparcamiento. No se ha movido: de ahí dependen la tienda y un garaje.

## Qué cambia también en el juego normal
- Castillo, iglesia, plaza de toros y Carrefour nuevos, con sus choques. Al campanario se sube ahora por el lado oeste de la torre, y al patio del castillo se puede entrar andando.
- Fachadas: los grises claros de las fotos del Catastro se tomaban por piedra; ahora son cal. Las casas sin foto usan los tonos de las que sí tienen.
- Los coches aparcados junto a la acera y el tráfico extra salen solo con Next.

## Guía, acción y radio (tanda C)
- **`next/guia.js`**: círculos en la calle (una sola orden de dibujo), tarjeta Aceptar / Ahora no, siete tipos de trabajillo que salen cerca de ti, avisos del pueblo marcados y lista «¿Qué hago?» (botón bajo el radar, tecla J, menú y mapa). Con la guía activa, las misiones de `game.js` ya no arrancan solas al pisarlas.
- **`next/accion.js`**: salto, combo de puños, caída, puntería a dos manos, policía armada (desde 2 estrellas) y patrullas que tiran (desde 3), gente que huye o graba, velo y latido con poca vida, pistola de partida una vez por partida guardada (`S.nx.arma`).
- **`next/radio.js`**: el botón de música abre el menú (emisora, volumen, apagar).
- **Motor**: cuatro grabaciones reales mezcladas según las revoluciones; `mezcla()` y `explosiones()` tienen prueba.
- **Alcantarilla**: tapa en (-880, 344), junto al Jin Bazar, cuya posición (-857, 372) ya estaba en `PLACES`.

## Mundo, alturas y bandas (tandas D y F)
- **`next/destino.js`**: buscador «¿A dónde vamos?» con sinónimos. **`next/mapa.js`**: puntos por clase, filtros de un toque, sitio elegido siempre señalado; dentro de Next sustituye a los puntos que pintaba `game.js`.
- **`next/altura.js`** castillo, torre, andamio, parkour y ala delta · **`next/tiro.js`** campo de tiro y armería · **`next/bandas.js`** zonas · **`next/ratas.js`** misión de las alcantarillas · **`next/tiempo.js`** tormenta, tornado y huracán.
- **`next/cohete.js`** lanzadera humana y cohete de la estación · **`next/retratos.js`** retratos ilustrados · **`next/personaje.js`** once personajes para elegir.
- **`calle.js` → `despeja()`**: quita el choque de postes y troncos dentro del carril. Medido sobre 52.148 puntos de calle: queda 1 con roce (antes, 208 de 74.872 con un muestreo más fino).

## Jugar en grupo (tanda E)
- **`next/grupo.js`**: seis juegos (`golpe`, `airsoft`, `deriva`, `monte`, `caza`, `pesca`), solos o con la sala. Con sala: `plan.k` lleva el juego, `plan.t` es la semilla de los sitios (salen iguales a todos) y cada uno publica `p|plan|puntos|extra` en su ficha. En el golpe, los puntos son una máscara de bits que se une entre todos.
- **Copiloto**: puerta que sigue al coche del amigo; al subir, `p.ocupado` y se dispara con `arsenal.desde()`.
- **`next/voz.js`**: audio directo entre móviles (WebRTC). Señales en `online/salas/<código>/voz/<para>/<de>`; llama siempre el identificador menor. Servidor STUN público y **sin TURN**: entre dos redes móviles muy cerradas puede no conectar. Los de la sala pueden ver la dirección de internet de cada uno: se avisa en pantalla.
- **`next/airsoft.js`**, **`next/caza.js`** (caza y pesca) y **`next/punteria.js`** (cámara de hombro).
- **`next/promotor.js`**: nueve solares, precio que cambia cada día, grúa, color, negocio, azotea y rótulo. Los tres pinares se pueden quemar: si lo apagas, el suelo baja al 22 %, y los vecinos te buscan. Se guarda en `S.nx.solares` y se sanea al leer.
- **Hace falta que Said despliegue `nube/database.rules.json`** para la voz y los seis juegos con sala. Hasta entonces, en solitario va todo.
- **Mínima**: `ARB.radio = 27` (árboles detallados solo de cerca). Castillo: de 388.000 a 201.000 triángulos.

## Con amigos, noche y retos (tanda G, app 0.5)
- **`next/batalla.js`** «Último en pie»: paracaídas, 24 cajas, niebla en ocho fases, 8, 9 u 11 bots. Con sala, el primer uid que siga dentro simula los bots y los publica en `b`; los daños van como sucesos `[seq, destino, daño]`. `plan.q = 'todos'` es todos contra todos; con cualquier otro valor, equipo. La baja a otro jugador se cuenta cuando su ficha confirma que ha caído.
- **`next/noche.js`**: de tres a cinco pruebas seguidas, puntos y podio en la plaza de toros. **`next/gestos.js`**: gestos (B) y marcar sitio (G). **`next/gatillo.js`**: disparo mantenido.
- **`next/retos.js`**: tres retos al día, iguales para todos (salen de la fecha), y racha. Escuchan los motivos de `prog.da(cuánto, motivo)`: si se cambia un motivo, hay que cambiarlo en `CAJONES`. Salen en «¿Qué hago?» → Jugar y en el móvil.
- **Resolución**: `ponPR` borra el lienzo, así que solo se llama justo antes de dibujar (`otraPR` en `main.js`). Hacerlo después de pintar daba un fotograma negro.
- **Mínima, durante la batalla**: hasta 121 órdenes y 163.000 triángulos en vertical, en las dos vistas medidas.
- Las reglas nuevas (`b`, `g` y el plan `batalla`) también esperan a que Said las despliegue.

## Conducción, sonido, palacio y campo (tanda I, app 0.7)

- **Conducción** (`fisica.js`): aceleración y topes más bajos, la cámara más cerca y golpes menos dañinos. La policía (`carPhys` en `game.js`, detrás de `window.__next`) acelera como tú, y aprieta (`car.tiron`) solo cuando se queda atrás.
- **Motores** (`motor.js`): ocho grabaciones reales a cuatro alturas de vueltas, que se funden según revoluciones y carga. `DE` dice qué motor lleva cada coche.
- **Armas** (`disparos.js`, `arsenal.js`): chasquido, cuerpo y cola de grabaciones reales, disparados en el mismo fotograma que el fogonazo.
- **Mansión** (`palacio.js`): estilo «Palacio de neón» por defecto. Carretera de puerta a puerta (`CARRIL`, `PUERTAS`) y torre desde la que saltar. Los otros estilos siguen en Reformas.
- **Saltar** (`salto.js`): desde un borde o ladera se elige paracaídas o ala delta. En el aire: Espacio, paracaídas; E, ala delta; X, traje.
- **Riscos y secretos** (`cumbres.js`): ocho riscos sobre cimas reales (los nombres son inventados), con cofre y dianas, y doce secretos que se buscan de oído.
- **Encargos** (`guia.js`): quien ofrece trabajo está en la calle y te llama; y suena el móvil de vez en cuando.
- **Neones** (`neones.js`): un marco de neón en cada comercio real (`ATTACH39.signs`). Todo el pueblo son dos órdenes de dibujo.
- **Zaeta 3.0 Biturbo**: deportivo japonés de los noventa, con modelo de licencia libre y nombre propio.

## Calidad y física de ordenador (tanda J, app 0.8)

- **Solo en ordenador.** En táctil `solidos.js` devuelve un objeto vacío, no se descarga Jolt y Ultra no sale en los ajustes.
- **Ultra** (`ultra.js`, `imagen.js`): brillo del sol y del cielo en asfalto y adoquín, relieve con profundidad, niebla con volumen, sombras más finas, hierba más densa y bordes limpios acumulando fotogramas. A quien ya jugaba en buena calidad se le sube una sola vez (`g.conUltra`).
- **Física** (`solidos.js`, Jolt): el mundo es sólido por losas de 32 m alrededor de lo que se mueve. Farolas, bancos, mesas y sillas se arrancan y vuelven a su sitio a los 40 s si estás a más de 95 m. A los coches se les sueltan parachoques, capó, maletero y puertas, y pueden volcar. `joltLoad50()` crea un mundo nuevo cada vez: no se llama dos veces.
- **Manos y armas** (`manos.js`, `armas.js`, `porte.js`): dedos con falanges que se cierran sobre cada empuñadura. En primera y en tercera persona.
- **Unreal** (`unreal/`, `docs/gemini-unreal.md`): datos reales y generador de Blender para una versión aparte.

## Límites conocidos
- Las alturas y alzados de los monumentos son estimados: hacen falta fotos de las cuatro caras.
- La ortofoto trae coches y sombras pintados en el suelo; de cerca (0,4 m por píxel) se ve borrosa.
- Las fachadas tienen relieve y ventanas con fondo, pero salen de cuatro tipos: no son la fachada real de cada casa.
- El protagonista nuevo no enseña la ropa ni el corte de pelo comprados; se puede apagar en los ajustes.
- La velocidad en una tarjeta gráfica real está sin medir: se ha hecho en un servidor sin tarjeta. Referencia de la primera versión, misma vista del castillo en calidad alta: 840 llamadas de dibujo y 3,4 millones de triángulos por fotograma, frente a 718 y 2,3 del juego normal. Los vecinos nuevos y el pueblo cuestan unos 0,25 ms de procesador por fotograma.

## Página de presentación (`presenta/`, 26-12)
- Se abre en `/presenta/`. Son tres archivos sin librerías: `index.html`, `presenta.css` y `presenta.js`. Los vídeos están grabados del propio juego, fotograma a fotograma.
- Cada vídeo se pide al acercarse. En el móvil se usa la versión pequeña (`-m.mp4`). Con ahorro de datos o movimiento reducido solo salen las fotos.
- **Descargas:** apuntan a la última versión de GitHub (`releases/latest/download/`). Los nombres no cambian nunca: `ValdeiglesiasWanted.apk` y `ValdeiglesiasWanted-PC.zip`. Con cada versión hay que cambiar en la página el tamaño y la huella SHA-256.
- **iPhone y ordenador:** se instala desde el navegador (`next.webmanifest`).
- **Ponerla de portada:** hoy la raíz sigue siendo el juego. Para que sea la presentación, en el Vercel del dominio: `"redirects": [{ "source": "/", "destination": "/presenta/", "permanent": false }]`. El juego de siempre queda en `/index.html`. Quien lo tenga instalado abre la raíz, así que también pasaría por la presentación.
- Seguridad: `docs/seguridad-web.md`.
