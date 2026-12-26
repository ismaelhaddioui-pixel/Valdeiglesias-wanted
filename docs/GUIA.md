# Valdeiglesias Wanted: guía completa

> Era el `CLAUDE.md` de siempre, entero. Lo que hay que saber en cada sesión está ahora en `AGENTS.md`;
> esto se consulta cuando hace falta. Los bloques nuevos se siguen apuntando aquí.

Juego 3D estilo GTA de San Martín de Valdeiglesias (Madrid). Se juega en el navegador (móvil y ordenador).
Web: https://valdeiglesias.saiid.es (Vercel) y https://ismaelhaddioui-pixel.github.io/Valdeiglesias-wanted/ (GitHub Pages). Las dos sirven la rama `main`.

## Cómo trabajamos
- Somos tres (Ismael, su hermano y Said, cada uno con su Claude) y los tres somos administradores. No hay normas: se puede
  subir directo a `main`, abrir un Pull Request o lo que haga falta en cada momento.
- Para no pisarnos, conviene bajar lo último antes de empezar: `git pull origin main`.
- Los textos del juego, los commits y los mensajes suelen ir en español.

## Archivos
- `index.html`: la página, el menú, el HUD y los estilos.
- `tema.css`: el tema visual (azul noche, crema y rosa). Va al final para pisar los estilos de `index.html`.
- `game.js`: todo el juego (más de 14.000 líneas, hecho por bloques). Usa Three.js r188 (en `lib/`, ver abajo).
- `data.json`: calles y edificios reales del pueblo (sacados de OpenStreetMap).
- `music/`, `sfx/`, `voz/`: música, efectos y voces (`voz/map.js` dice dónde está cada frase).
- `lib/`: `three-r188b.min.js` (Three.js r188 con `GLTFLoader`, `MeshoptDecoder` y `SkeletonUtils`, en un solo archivo que deja todo en
  `window.THREE`, guardado en el repo para que funcione sin conexión), `js-yaml.min.js` e `iconos.js`.
  Para cambiar de versión: `npm i -D three@<versión>` y `npm run vendor:three` (sale de `scripts/three-vendor.js`).
  La versión va en el nombre del archivo: si la cambias, cambia también el nombre (en `index.html`, `sw.js` y `package.json`).
  Si no, los móviles que ya tenían el juego guardado mezclan el Three.js viejo con el `game.js` nuevo y se rompe.
  Color real (sRGB) con tono de cine ACES (exposición .7). Las luces van ×π (`LI`). Las `CanvasTexture` salen ya en sRGB.
  Bloque 29: el cielo del momento se usa como entorno (reflejos de coches y modelos PBR). No cambies `renderer.setPixelRatio` a mano.
- Modelos 3D (`.glb`): `gente/` (vecinos con animaciones, y sus texturas de piel en `gente/piel/`),
  `coches/` (coches y policía; los del tráfico en `coches/calle/`, que carga `streetLoad()`; los de Said en `coches/said/`, que carga `realLoad()`: todas las patrullas (Policía Local y Guardia Civil), deportivo, 4x4, motos y patinete) y `arboles/`. Texturas del suelo y paredes en `tex/` (`.webp`).
  Los `.glb` de `gente/`, `arboles/` y `coches/said/` van comprimidos con meshoptimizer. Para meter uno nuevo: `npm run modelos -- gente/nuevo.glb`
  (en los vecinos, añade `--animaciones=Idle,Walk,Jog,Punch_Right,Drive,Sit`: son las que usa el juego; las demás están en el historial de git).
  Se cargan siempre con `GLB.load(...)`. Sus vértices son enteros: usa `geoFloat()` antes de mover o escalar la malla.
- `fuentes/`: letras propias (Barlow Condensed y DM Serif Text, sin pedir nada a Google). `assets/`: imagen del título.
- `CREDITOS.md`: de dónde sale cada recurso de fuera y su licencia. Si añades uno, apúntalo ahí (solo CC0, OFL, MIT o parecidas).
- `nube/`: reglas de Firestore y configuración de Firebase (ver «Partida en la nube»).
- `manifest.webmanifest`, `icons/` y `sw.js`: el juego se puede instalar como app (PWA).
  En iPhone: Safari → Compartir → «Añadir a pantalla de inicio». `sw.js` guarda los archivos para
  que cargue rápido y abra sin conexión. Si añades un archivo básico a la lista `CORE` de `sw.js`,
  sube el número de `CACHE` (ahora es `vw-v21` → `vw-v22`). La música no pasa por el service worker (Safari la pide por trozos).

## Cómo está organizado `game.js`
- Está hecho por **bloques** que se añaden uno detrás de otro. Cada bloque tiene una función
  `buildBlockN()` que se llama al arrancar (en `boot()`, al final del archivo) y otra `updBlockN(dt)` que se llama en
  cada fotograma (dentro de `update(dt)`, junto a `updMission`). No todos tienen las dos: el 4, 5, 12 y 14 solo tienen `updBlockN`, y el 15 ninguna.
- Cada bloque empieza con un comentario `BLOQUE N · ...` que dice lo que trae. Búscalo para encontrar las cosas:
  - Principio (sin número): escena, mundo, monumentos, coches, tráfico, gente, jugador y peleas.
  - EXTRAS: interiores, tiendas, inventario, armas y gente del pueblo. Después, el bloque 3: día y noche, móvil, mapa.
  - 4 La Oficina y misiones secundarias · 5 modo historia, casas, garajes y negocios · 6 eventos sorpresa y Pelayos ·
    7 daños, radio, lluvia, helicóptero · 8 cielo, semáforos, marquesinas, buscador del mapa · 9 flechas del móvil,
    rueda de armas, billar · 10 inmobiliaria «Hogares» · 11 días de la semana, horarios y sonido · 12 conducción en el móvil ·
    13 alijo de la abuela de Gary, Carrefour, motos · 14 mapa a pantalla completa · 15 rendimiento · 16 la fiesta de cada noche ·
    17 combate, armas e inventario tipo GTA · 18 pausa · 19 app instalable (PWA) · 20 cuenta y partida en la nube ·
    21 petanca y el instituto · 22 motos, BET SMV, okupas · 23 Ayu, biblioteca, rasca · 25 todos los comercios, la Nave, DJ ·
    26 comercios útiles, cocina y despensa · 27 la casa del Barrio, los que arreglan, Jason y Arid ·
    28 la historia en archivos aparte (`historia/`) · 29 reflejos del cielo (entorno PMREM) ·
    30 persecuciones (la policía sigue las calles con `findRoute` y te pierde si no te ve) · 31 online (ver «Online») ·
    32 música de club generada (`CLUB`), cabina de DJ y baile con ritmo, La Nave con Dani Bao, anfiteatro nuevo y liga SMVfree,
    Pinchegram con publicaciones e historias, salseos, pádel y baloncesto jugables (`mg28`), alcoholemia y multas (`fineDlg`) ·
    33 Gusap y Petamóvil (dry++), animación al consumir, fiestas y peñas (Morada y Amarilla), techo y luz de lo de Gary,
    seguridad de coches y registro en Talleres, permiso de armas, Champi, El Primillo, Fuki, Martín y Rafi, Armando y los afters ·
    34 La Avispa (solo se la liga una vez, en fiestas en el Lillo's); el Zumbido, enfermedad inventada: Daperez avisa por Gusap,
    Paco Alexis tiene la cura en un sitio al azar y hay 20 horas para encontrarle; si no, animación final y se acaba la partida ·
    35 margen de la policía al empezar (`S.grace`) y menos patrullas, los minijuegos no abren la pausa, álbum de coleccionables (`COLS`)
    y la casa de José Ortu (pastilla «Jesús te ama», te fía y te llama para que le pagues) ·
    36 saltar (`doJump`, tecla V) y andar por tejados (`roofAt`), emboscadas/tiroteos/chivatos al llegar en las misiones (`stepGate`),
    carpas de las peñas tras la plaza de toros, casas abandonadas del Barrio (la fiesta clandestina se quitó en el 45), Hogar del Pensionista (mus, dominó,
    siete y media), llamadas con misiones (`CALLS`: broma de Yisus, tejados), taller de Dámaso (`MODS`, homologar en Talleres) y gasolina (`GAS`).
    37 radios reales de internet en directo (`RADIOS37`: trap, rap de EEUU, reggaetón, afro y techno; van en `RADIO` con `live` y `g37`) ·
    38 saltos de verdad: agarrarse a bordes y subir (`ledge38`, `startMantle38`), trepar muros (`startWall38`), saltar sobre coches
    (`carTopAt`), salto con carrerilla y control en el aire; los tejados a dos aguas guardan `eave`/`rh` y `roofH()` da su altura en cada punto.
    Mamelo y Jareto venden dentro de sus casas (`homeIn38`) ·
    39 comercios sin repetir (`PLACE_DUP39`: los de `PLACES` que ya existían con otro nombre) y cada comercio pegado a la fachada de su edificio
    (`attachDoors39`: puerta y cartel en la pared, no flotando); casa nueva de Mamelo en la calle de detrás de la plaza de toros
    (paredes negras con LED, tele gigante con vídeo, simulador de carreras `raceSim39`, cabina de DJ, cafetera y vitrinas) ·
    40 escaparates con su negocio bajo cada cartel (`frontTex40`), Otmane trabaja en el Eneldo, sale de fiesta y es un pesado (`OT40`, se calla con un cigarro),
    la Lola regala joyas (se venden en la Joyería Rubí), misión «Rebuscando con la Lola» con jefe final (`MIS_CONT`, la Bolsa Madre, con animación de cómo se transforma `updTrans40`),
    la Lola liándose con Paco Gorito o Paco Alexis (`LIO40`, Daperez da la pista en Pinchegram) y coleccionables con rareza, pista, radar y premios (`COL_EXTRA40`) ·
    41 Alimentación Lili abre hasta la 1 y vende tabaco; algunas noches (1:00–4:30) Lili vende en la puerta con la persiana bajada (`LILI41`):
    si la pilla la Guardia Civil para 2 días, y a la 11.ª vez le precintan la tienda una semana (`S.lili`) ·
    42 el Campillo de la Calle del Rosario (`CAMP42`: fútbol Rosario FC contra Los Cristianos de 17:00 a 19:30 con apuestas, baloncesto de los gánsteres
    de 20:00 a 23:30) y el parque de abajo (petanca y columpio gigante); Bar Araceli (Araceli la cotilla fuera, Antonio el camarero borde y tragaperras `slot42`);
    más luz de noche; las llamadas sueltan el ratón sin pausar (Enter/Y contesta, N/Retroceso cuelga); `attachRest42` pega los locales que faltaban;
    carteles de «Se vende» como pancartas de inmobiliaria (`propSigns42`) y música ambiente generada en la pausa (`PM42`) ·
    43 al cargar apareces en tu mejor casa (`homeSpot43`); garaje por dentro con tu colección (sala `garaje43`, índice 50); los coches guardados recuerdan
    su modelo y color (`S.cars[id].look`, `carLook43`/`applyLook43`); Talleres Pasa y Monta ya no registra robados, lo hace el Desguace El Chatarras;
    licencia de armas una sola vez (teórico + práctico en la galería de tiro `range43`), y si te la retiran puedes volver a examinarte ·
    44 gasolineras y lavaderos que funcionan: desde el coche, E reposta o lava (`findInteract` mira `gasNear44`), bidón de gasolina para ir a pie,
    lavado con animación (`washCar44`); la gasolinera y el lavadero apoyan en su suelo y la gasolina dura bastante más (solo tiene `buildBlock44`).
    45 nada encima de la carretera: `freeP45`/`freeRect45` buscan sitio libre (gasolineras, Desguace El Chatarras, taller de Dámaso);
    `reattach45` cambia un local de fachada: estanco en la Corredera Baja, la Parrilla de Corona junto a Ayu (dentro, Victor con gorra y popper),
    Las Vegas al otro lado de la calle y La Nave en la calle de las Fraguas (solo invita Dani Bao, también por Gusap; el Porroncho no va).
    La nave de piedra ya no tiene fiesta clandestina: ella y la casa abandonada son paranormales (`PARA45`: fantasma, pruebas que investigar).
    Daperez y los dos Jonis van cada uno por su lado (`updTrio45`, a veces juntos en la Marquesina). Más gastos: ronda en bares, cena con los colegas,
    Rolex y cadena en Rubí, botella VIP, directo de Daperez, invertir con Dani Bao y sobornar a la policía. Trepar edificios enteros solo en la misión
    de Fuki (`climbMax45`). Ayub (`AYUB45`): se te acopla y puede pasar tu material (vende fatal o le roban; tú decides si cobrarle).
    46 llamadas de todo tipo (`updCalls46`): bromas de Yisus (`YISUS46`), llamadas absurdas (`CHAT46`), salseos de Daperez (`SALSEO46`) y las de misión;
    `chatCall46(quién, frases, opciones)` hace una llamada de charla. La misión de Fuki es más difícil: aros en orden con tiempo, si tocas el suelo pierdes,
    luego la policía y Fuki que se escapa sin pagar (`ROOF46`). Las demás misiones pueden traer giros (`twist46`: prisa, la secreta, pinchazo) y más emboscadas.
    47 `save()` mezcla con lo que ya había en `localStorage` (antes borraba lo de los bloques que aún no habían cargado: por eso no se guardaban los coleccionables).
    Coleccionables con reto (`RETO47`: de noche, en un tejado bajo, enterrados con `dig47`, con candado `lock47`, vigilados), sin columna de luz y radar solo de cerca.
    El amor con conversaciones (`LOVEQ47` y gustos de cada una en `LOVEP47`: una mala respuesta la enfada ese día), Gusap con ellas y citas con plan.
    Incendio del pantano: camión al lado, depósito de agua que se rellena en la orilla, viento y excursionista atrapado (`FIRE47`); si la misión queda lejos
    y vas a pie, aparece un coche cerca (`lift47`). Fiestas: el DJ admite estilos, propina, saludo por el micro, cubata y subir a la cabina (`djExtra47`),
    y momentos en la pista (`MOMENTS47`).
    48 casino de BET SMV en ventana propia (`CAS48`, pausa el juego): ruleta con tapete completo (plenos, docenas, columnas, suertes), rueda animada y crupier;
    póker de cambio contra Igli con reparto animado, descartes y faroles (`PK48`). Goricar trae también los coches del garaje (15 €, `jakiList48`).
    Hambre (`S.hunger`, barra naranja bajo la vida): baja con el tiempo, a 0 pierdes vida y bien comido te curas solo; la comida la sube según su `hp`.
    Piscina municipal (11–20:30): 100 m con récord (`swim48`), trampolín (`dive48`) y tomar el sol. Pádel: toda la pista sirve para jugar, torneo de 3 rondas
    (`padelRound48`, `PADEL48.cb` recibe si ganas) y gente jugando. Enemigos de misión que nacen dentro de casas o se atascan aparecen cerca (`updStuck48`).
    49 disparar mejor: mirilla que sigue al arma, se abre al moverte o disparar y se pone roja con objetivo (`AIM49`), marca en el suelo, apuntar con el botón derecho o 🎯 en el móvil (más preciso y algo de zoom) y la puntería prefiere a quien te ataca.
    50 librerías libres que se cargan solo cuando hacen falta (`lib/`): Recast Navigation hace una malla de navegación alrededor de las peleas y misiones y los enemigos rodean las casas (`NAV50`, `b.nav`); Jolt Physics hace saltar piezas de verdad en choques fuertes y explosiones (`JOLT50`, `debris50`). Si no cargan, el juego sigue igual. Texturas nuevas: se pueden hacer con Material Maker (programa aparte) y guardarlas en `tex/` como `.webp`.
  - No hay bloque 24. Si añades uno nuevo, el siguiente es el **51**: crea `buildBlock51()` (llámalo en `boot()`) y `updBlock51(dt)` (llámalo en `update(dt)`).
- Lo nuevo va mejor en un bloque o función nueva, en vez de reescribir lo que ya hay.
- Piezas útiles:
  - `mk(id, lat, lon, ...)` / `placeDoor(...)`: poner una puerta o local en el mapa.
  - `roomShell(id, índice, ancho, fondo, pared, suelo, techo)` + `finishRoom(R)`: interiores.
    Cada interior usa un índice distinto. Ya están usados del 0 al 24 y del 26 al 50 (los locales de plantilla
    `TPL` del bloque 25 usan del 32 al 37, 41 y 42). Para uno nuevo usa el **51** o siguientes (44-45 peñas, 46 casa de José Ortu, 47-48 casas abandonadas, 49 Hogar del Pensionista, 50 garaje).
  - `addChar({...})` / `mkChar({...})`: personajes con frases (`lines`) y opciones (`extra`).
  - `roomNPC(sala, x, z, giro, aspecto, nombre)`: gente dentro de los locales.
  - `SHOPS`, `ITEMS`, `WEAP`, `HOURS`: tiendas, objetos, armas y horarios.
  - `openDlg({ name, text, opts })`: diálogos.
  - Pausa (bloque 18): el juego no avanza mientras `isPaused()` es verdad (menú ☰, mapa, misiones,
    inventario, rueda de armas, guardar/cargar o la pantalla de pausa de Esc). Si añades una ventana
    a pantalla completa que deba parar el juego, añádela ahí. Los diálogos, tiendas y el móvil no pausan.
  - Locales a pie de calle: `SHOPV` (bar, panadería, frutería, se alquila; tira `shopTex`) y `shopWall()` decide qué plantas bajas
    los llevan (calles de `SHOP_ST` y alguna suelta en el casco). Para otro tipo de local, añádelo a `SHOPV` (como mucho 8: la tira no debe pasar de 4096 px).
  - `buildKit()`: balcones, persianas, rejas, cornisa, zócalo y esquinas de sillería. `urbanGround()`: grava y huerto junto a las casas.
  - `markShop()` repinta la tienda abierta (qué puedes pagar y cuántos tienes).
  - Resolución automática (`autoRes`): baja la resolución si el móvil va lento. No cambies
    `renderer.setPixelRatio` a mano; usa `applyQuality()`.
- Ruta del GPS: `routeTo(p)` marca un destino, `gpsGoal()` decide a dónde lleva (misión, marca del jugador o historia) y `findRoute()` busca
  el camino en una red propia (`buildGps()`, distinta de la del tráfico) que une las calles que se cruzan sin compartir punto.
- Las coordenadas del mundo salen de lat/lon: `x = (lon + 4.39865) * 84849`, `z = -(lat - 40.3625) * 111030`.
- Memoria (importa en el iPhone: Safari cierra la página si se pasa): `GB.mesh(material)` guarda la malla comprimida (`pack()`) y vacía el `GB`; además `face()` la va
  comprimiendo por trozos (`chunk()`) para que no haya un pico al cargar.
  En el móvil además suelta la copia del ordenador al subirla a la gráfica, así que no leas ni cambies los vértices del pueblo después
  de dibujarlo. Si necesitas retocar una malla, usa `mesh(null)`. Pruébalo también con `npm run test:humo -- --movil`.
  Las texturas de todos los modelos `.glb` se reducen solas a 512 en el móvil (`texMovil()`, dentro del cargador `GLB`, que además reintenta las que fallan): carga siempre los modelos con `GLB`.
- Rendimiento (míralo con `npm run perf -- --perfil`, y con `--raiz=` para comparar con otra copia del repo):
  - Al principio de `game.js` se cambia `updateMatrixWorld`: en cada fotograma se saltan los objetos escondidos y los que no se han movido.
    Por eso no escondas nada de lo que dependa otra cosa visible (por ejemplo `sun.target`, hacia donde apunta el sol). La prueba de humo avisa si algo queda mal colocado.
  - Lo que se repite por todo el mapa (árboles, rocas, viñas) va con `instParcelas()`: una malla por parcela de 400 m, para no pintar lo que no se ve.
  - Las luces de los locales (`LUCES`) solo se encienden dentro. Una luz de punto encendida la calcula cada píxel de la calle.
  - En lo que corre en cada fotograma, usa `setHTML(el, html)` para el HUD (solo escribe si cambia) y no crees listas ni funciones.
- `window.__game` expone muchas cosas internas para probar desde la consola del navegador.

## La historia (`historia/`, bloque 28)
- Las frases de los personajes (`personajes.yaml`) y las misiones secundarias nuevas (`misiones.yaml`) están en archivos
  de texto que escribe el amigo de Said sin tocar código. Guía para él: `historia/LEEME.md`.
- Si un personaje sale en `personajes.yaml`, sus frases mandan sobre las de `game.js`: cambia las frases allí, no aquí.
- El juego los lee al arrancar con `lib/js-yaml.min.js`. Si algo está mal, lo ignora y lo apunta en `__game.historia.errores`;
  la prueba de humo falla con esos errores.
- `historia/LISTA.md` (ids de personajes y sitios) se regenera con `npm run test:humo -- --lista` cuando añadas personajes o sitios.
- `.github/workflows/historia.yml`: un PR que solo cambia `historia/`, de alguien de la lista `AUTORES`, se prueba y se junta solo.
  Ejecuta el código de main y del PR solo coge `historia/`, así nadie puede colar código por ahí.

## Partida en la nube (bloque 20, Firebase gratis)
- Proyecto de Firebase `valdeiglesias-wanted` (plan Spark, gratis). Lo administra Said (soudrich).
- Cuentas con usuario + contraseña, sin correo: el usuario se guarda como `usuario@jugadores.valdeiglesias-wanted.firebaseapp.com`.
- Cada partida está en Firestore en `partidas/{uid}` con `{ json, ts, name }`. `json` es lo mismo que hay en
  `localStorage['valdeiglesias']`. Las reglas (`nube/firestore.rules`) solo dejan a cada uno leer y escribir la suya.
- Se sube sola cada 20 s si hay cambios (`cloudPush`) y al salir. Al abrir el juego, si la nube es más nueva
  que el dispositivo, se baja y se recarga. Si al entrar hay dos partidas distintas, el jugador elige.
- Si añades datos nuevos a la partida, van dentro de `save()`/`applySave()` como siempre: la nube guarda lo mismo.
- Para cambiar las reglas: edita `nube/firestore.rules` y, con acceso al proyecto, `cd nube && npx firebase-tools deploy --only firestore`.
- La clave `apiKey` del código es pública (así funciona Firebase en la web); lo que protege los datos son las reglas.

## Online (bloque 31, Firebase Realtime Database gratis)
- Quien tenga cuenta activa «Jugar online» en la ventana de la cuenta y ve a los demás por el pueblo: nombre, ropa, si van a pie, en coche o en moto.
  Son «fantasmas»: no chocan ni se pegan (cada uno tiene su propio tráfico y su propia gente).
- Sin librerías: cada jugador escribe su ficha `online/pueblo/j/{uid}` con `fetch` (hasta 4 veces por segundo si se mueve, un latido cada 3 s si no)
  y escucha a todos con `EventSource` (streaming de la API REST). Al irse borra su ficha; si se corta, los demás le quitan a los 20 s.
- Reglas en `nube/database.rules.json`: solo leen los que tienen cuenta, cada uno escribe solo la suya con el nombre de su cuenta,
  formato fijo y como mucho unas 6 escrituras por segundo. Pruebas: `npm run test:rules` (necesita Java 25).
- Plan Spark: 100 conexiones a la vez y 10 GB al mes de bajada. Con 10 jugadores a la vez son unos 250 MB por hora.
- Para cambiar las reglas: `cd nube && npx firebase-tools deploy --only database`.
- Para probar en local con los emuladores (`firebase emulators:start --only auth,database` en `nube/`): `localStorage.vw_emu = '1'` en `localhost`.

## Errores de los jugadores (`errores.js` y `errores.html`)
- `errores.js` se carga lo primero y manda a Firestore (`errores/`) los errores de JavaScript, los archivos que no cargan, la pérdida
  de WebGL y los cierres de golpe (deja un «latido» en `localStorage` y, al volver a abrir, ve si se cortó a medias).
  No manda nombre ni cuenta. Como mucho 10 avisos por sesión, sin repetidos. En `localhost` no manda nada.
- `errores.html` los enseña agrupados, con un botón para copiar el resumen. Hay que haber entrado en la cuenta del juego y que exista
  el documento `admins/{uid}` en Firestore (se crea a mano en la consola de Firebase).

## Antes de subir (recomendado)
- Conviene comprobar que no hay errores de sintaxis: `node -e "new Function(require('fs').readFileSync('game.js','utf8'))"`.
- Y abrirlo en el navegador para probar lo que has cambiado, en móvil también si tocas controles o HUD.
- `npm run lint` avisa del código que no se usa y de errores en `game.js`, `errores.js` y `sw.js`. También pasa en GitHub.
- Prueba de humo: `npm ci` una vez y luego `npm run test:humo`. Arranca el juego, entra en todos los interiores,
  empieza todas las misiones y falla si sale algún error de JavaScript o falta un archivo (tarda unos 2 minutos).
- GitHub Actions (`.github/workflows/pruebas.yml`) pasa estas pruebas solo en cada PR y en cada subida a `main`.

## Contenido del juego
- No hay normas de contenido: se puede meter lo que se quiera (personajes, marcas, sitios reales…).

## Motor nuevo de pruebas (`motor.html`, Babylon.js)
- Página aparte, el juego de siempre (`index.html` + `game.js`) no depende de ella.
- Código en `src/` (TypeScript con Babylon.js, física Havok y tráfico con Yuka) y pruebas en `tests/`.
- Necesita Node y compilar: `npm ci`, `npm run dev` para probar, `npm test` y `npm run build` (sale en `dist/`).
- GitHub Pages sirve `main` tal cual, así que `motor.html` no funciona en la web hasta que se monte una compilación automática.
