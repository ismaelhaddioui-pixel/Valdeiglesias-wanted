# Plan 1.0 · El pueblo es de todos

**Objetivo:** que un grupo de amigos tenga su propio San Martín, lo mejore jugando, se gasten putadas y, al volver mañana, siga todo como lo dejaron.
**Punto de partida:** app 0.6, rama `valdeiglesias-next`. Qué hace cada archivo: `docs/next.md`.
Las decisiones marcadas con 🙋 son del dueño: se le preguntan antes de hacerlas.

## Lo que ya existe y se amplía (no se rehace)
| Idea | Ya está en | Qué le falta |
| --- | --- | --- |
| Jugar con amigos | `salas.js` (código de 6 letras), `grupo.js`, `noche.js`, `voz.js` | La sala no guarda nada: al salir todos, se pierde |
| Subir de nivel | `progreso.js` (`da`, `nivelDe`, `PREMIOS`) | Nivel del pueblo, además del de cada uno |
| Construir | `promotor.js` (9 solares), `obra.js`, `editor.js`, `finca.js` | Solo lo ve quien lo construye |
| Misiones | `guion.js`, `cronica.js`, `guia.js` | Misiones pensadas para varios, con papeles distintos |
| Zonas y bandas | `bandas.js` | Que las zonas sean del grupo |
| Bosque | `airsoft.js`, `caza.js`, `batalla.js`, `campo.js`, `bosque.js`, `ladera.js` | El airsoft se juega en el polígono; falta el pinar |
| Interfaz | `hud.js`, `mandos.js`, `mapa.js`, `movil.js`, `interfaz.css` | Un estilo único: cada pantalla va por su lado |

## Las cuatro versiones
Sale todo del mismo código. Una función nueva no está hecha hasta que funciona en las cuatro.

| Versión | Cómo se genera | Qué exige |
| --- | --- | --- |
| Navegador de ordenador | `npm run dev`, `/next.html` | Teclado y ratón; 1280×720 y 1920×1080 |
| Navegador de móvil | la misma | Dedo; 740×360 y 360×740; nada debajo del pulgar ni de la muesca |
| iPhone | `npm run next:navegador -- --paquete` y colgar `web-next/` con HTTPS | Rutas relativas, sonido tras el primer toque, abre sin red (`docs/iphone.md`) |
| Android | `npm run app:android` | Misma firma, `versionCode` mayor (`android/README.md`) |

`npm run comprobar` las revisa y dice qué no ha podido probar.

**Límites en calidad Mínima (Honor X6):** 210 órdenes de dibujo y 280.000 triángulos por fotograma. Lo nuevo sale de lo que ya hay: se fusiona, se instancia o se quita otra cosa.

---

## Fase 1 · Interfaz de GTA clásico
Un solo sistema visual para todo, en `next/estilo.css` y `next/marco.js`.
- **Radar** redondo u octogonal, abajo a la izquierda en ordenador y arriba en móvil. Vida y aguante en su borde, norte, y objetivo que se pega al filo cuando está lejos.
- **Arriba a la derecha:** hora, dinero, arma con munición y estrellas. Salen cuando cambian y se van.
- **Rueda de armas** y **rueda de gestos**: mantener pulsado; el tiempo se ralentiza jugando solo, nunca en sala.
- **Mensajes de misión:** título al empezar, objetivo en una línea abajo con el sitio en color, y «MISIÓN SUPERADA» con dinero, nivel y lo que se abre.
- **Menú de pausa** a pantalla completa con pestañas: Mapa, Pueblo, Misiones, Amigos, Datos, Ajustes. Se maneja con dedo, teclado y mando.
- **Móvil del juego** con las aplicaciones ordenadas; lo que esté repetido en el menú de pausa se queda en un solo sitio.
- Letra y dibujos propios o con licencia libre. El aire es de los clásicos; los logotipos, letras e iconos de Rockstar no se usan.

**Hecho cuando:** hay capturas de cada pantalla en los cuatro tamaños sin nada cortado ni tapado; el texto se lee a 360 px de ancho; ninguna pantalla usa el estilo viejo; jugando, el centro de la pantalla está libre.

## Fase 2 · Que dé gusto jugar
- **Moverse:** responder antes de 100 ms, girar con peso, saltar vallas y subirse a muretes con un botón.
- **Cámara:** no atraviesa paredes, se abre con la velocidad y vuelve sola detrás.
- **Disparar:** apuntado suave en móvil, retroceso, marca de impacto, sonido y reacción distinta según dónde da.
- **Conducir:** tres sensaciones claras (utilitario, deportivo, todoterreno), derrape controlable y golpes que se notan.
- **Policía:** se ve en el radar por dónde buscan, se pierde escondiéndose, cambiando de coche o de ropa.
- **Mando** (Gamepad API) en ordenador, Android e iPhone.
- **Primeros cinco minutos:** conducir, una misión corta, un amigo invitado o un bot, y una mejora del pueblo hecha.

**Hecho cuando:** cada cambio tiene su medida antes y después (tiempo de respuesta, metros de frenada, aciertos de un bot de prueba) y ninguna misión actual se ha roto.

## Fase 3 · El pueblo compartido (lo que marca la diferencia)
Cada grupo tiene **su** pueblo, con código, que dura aunque no haya nadie. La sala sigue siendo la reunión de un rato; el pueblo es lo que queda.

**Obras del pueblo.** Diez para empezar, en sitios que ya existen en el mapa: luces de las calles, fuente y plaza, castillo iluminado, polideportivo, skatepark cubierto, mercadillo, estación con tren al pantano, embarcadero, mirador de Canto el Guarro y escenario de fiestas. Cada una tiene cinco niveles que **se ven** y dan algo útil: más luz de noche, descuentos, viajes rápidos, misiones o vehículos nuevos.
**Cómo se avanza.** Con dinero y con materiales que se ganan jugando (madera en el monte, chatarra en el desguace, piedra en la cantera). Así aporta igual el que conduce que el que caza.
**Nivel del pueblo.** Sale de sumar las obras. Abre misiones, zonas y fiestas para todos.
**Solares y casas.** Lo que cada uno construye con `promotor.js` y `obra.js` lo ven los demás, con el nombre de su dueño.
**Diario del pueblo.** Al entrar: «Mientras no estabas…», con lo que se ha hecho y quién.
**Votación.** El grupo elige la siguiente obra y el alcalde de la semana, que decide el tema de la fiesta.

### Datos (Firebase Realtime Database, sin servidor propio)
```
online/pueblos/{código}/
  info            { n: nombre, de: uid, t }
  miembros/{uid}  { n: nombre, t }
  aportes/{uid}/{obra}   número que solo puede subir
  solares/{solar}        { u: uid, d: texto corto, t }
  faenas/{id}            { de, a, k: tipo, s: sitio, t, fin }
  diario/{id}            { u, k, d, t }
  votos/{semana}/{uid}   obra
```
- **El nivel de una obra no se guarda: se calcula** sumando `aportes`. Cada uno escribe solo lo suyo, así que dos personas a la vez no se pisan.
- **Sin conexión:** los aportes quedan en una cola en el móvil y suben luego. Se guarda el total, no «suma 50»: reintentar no duplica.
- **Trampas:** sin servidor no se pueden impedir del todo, y hay que decirlo. Las reglas limitan lo que se puede subir por escritura y por tiempo, el tamaño de cada campo y quién escribe dónde.
- **Lo que llega de otro es texto sin fiar:** se valida, se recorta y se pinta con `textContent`.
- **Coste:** el plan gratis de Firebase da 100 conexiones a la vez, 1 GB guardado y 10 GB de descarga al mes. Leer el pueblo una vez al entrar y escuchar solo `diario` y `faenas`; el diario guarda los últimos 50. 🙋 Pasar a plan de pago lo decide el dueño.
- **Partidas de ahora:** no cambian. El pueblo compartido es aparte y se puede jugar sin él.
- 🙋 **Las reglas (`nube/database.rules.json`) solo las despliega Said.** Se escriben y se prueban en el emulador; hasta que las despliegue, el pueblo compartido enseña «Aún no disponible» y el resto funciona.

**Orden:** cuentas puras con pruebas → reglas con pruebas en el emulador → dos navegadores a la vez → lo que se ve en la calle.
**Hecho cuando:** dos jugadores aportan a la vez a la misma obra y la suma es exacta; uno se va, el otro sigue y el primero lo encuentra al volver; un tercero de fuera no puede leer ni escribir; aportar sin red no pierde ni duplica nada.

## Fase 4 · Misiones de equipo y putadas
**Misiones para 2 a 4**, con papeles que se necesitan entre sí. Si falta gente, un bot hace el papel.
- *El golpe del Supeco:* conductor, el que entra, vigía con prismáticos y el que entretiene a la Guardia Civil.
- *Las fiestas en peligro:* llevar el escenario, la luz y al DJ antes de que anochezca.
- *Rescate en el pantano:* lancha, buceador y helicóptero.
- *Defender San Martín:* oleadas de Los de la Presa; lo que se mejoró en el pueblo ayuda a defenderlo.

**Putadas**, siempre con gracia y siempre con arreglo:

| Putada | Efecto | Cómo se quita |
| --- | --- | --- |
| Gallinas en el garaje | 20 gallinas sueltas en su casa | Cogerlas: da comida |
| Coche rosa chicle | Su coche, rosa y con claxon de feria | Lavarlo o quedárselo |
| Charanga a las tres | Una charanga le sigue tocando | Invitarles a algo |
| Multa de mentira | Papel en el parabrisas de un organismo inventado | Leerla entera |
| Estatua en la plaza | Su personaje en postura ridícula | Dura un día |
| Desvío por obras | Conos delante de su puerta | Pasar por encima |

Reglas: nada se destruye ni se pierde para siempre; máximo tres al día por persona y una a la vez por víctima; quien la sufre gana algo al arreglarla y puede devolverla; **modo tranquilo** para no recibir ninguna. Los textos no se meten con nadie por su origen, su físico ni su familia.

**Hecho cuando:** cada misión se ha terminado con dos navegadores y también solo con bots; si uno se desconecta a mitad, los demás pueden acabar.

## Fase 5 · El bosque
Un claro con cabaña en un pinar que ya exista en el mapa, como punto de encuentro, con juegos sobre lo que hay en `airsoft.js`, `caza.js` y `grupo.js`:
- **Airsoft en el pinar:** capturar la bandera, rey del cerro y todos contra todos; búnkeres, trincheras y torres de madera.
- **El lobo:** uno caza de noche con linternas y los demás se esconden o se disfrazan de matorral.
- **Caza por rastros:** huellas, viento y paciencia; animales más listos según el nivel; trofeos para la cabaña.
- **Supervivencia:** hoguera, noche, jabalíes, y encontrar el camino sin mapa.
- **Tirolinas y circuito** entre árboles, con tiempos del grupo.
- La madera y las pieles sirven para las obras del pueblo.

**Hecho cuando:** en Mínima, con ocho jugadores o bots entre los árboles, se cumplen los límites de dibujo; los disparos paran en los troncos; cada modo se gana y se pierde de verdad.

## Fase 6 · Cierre 1.0
Pulir lo que falle al jugar de verdad, primeras pruebas en Honor X6, Pixel e iPhone con lista de lo visto, notas de la versión, APK 1.0 y carpeta web.

---

## Qué está pendiente fuera del código
- Said: desplegar las reglas de la base de datos.
- Dueño: ubicación exacta de Canto el Guarro, La Rastraera y la finca de El Tiemblo; fotos del castillo y la iglesia; modelo exacto del Honor X6.
- iPhone de verdad: nadie lo ha probado todavía.
