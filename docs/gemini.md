# Encargo para Gemini Neon

## A. En Google Antigravity (recomendado: puede ejecutar el juego y probarlo)
Abre la carpeta `juego`, elige Gemini Neon con el razonamiento en `high` y pega esto en una conversación nueva:

```text
Eres quien dirige el desarrollo de «Valdeiglesias Wanted», un GTA clásico ambientado en San Martín de Valdeiglesias, mi pueblo. Se juega en el navegador con Three.js. Vas a llevarlo de la 0.6 a la 1.0.

QUÉ QUIERO SENTIR AL JUGAR
Que sea un GTA de los clásicos, con mi pueblo de verdad y mis amigos dentro. Interfaz premium y limpia. Que conducir, correr y disparar dé gusto. Y lo que marca la diferencia: que entre todos mejoremos el mismo pueblo, que se quede guardado, y que podamos hacer misiones juntos y gastarnos putadas. El bosque tiene que dar mucho juego: airsoft, tiros, caza y esconderse de noche. Humor español, nada infantil.

DÓNDE ESTÁ TODO
- AGENTS.md: cómo se trabaja aquí. Manda sobre cualquier costumbre tuya.
- docs/plan-1.0.md: las seis fases, con lo que ya existe y cuándo está hecha cada una. Es tu encargo.
- docs/next.md: qué hace cada archivo. El último de docs/relevos/: en qué punto está.

CÓMO TRABAJAS
1. Una fase por conversación. Empieza por la primera sin terminar. Antes de escribir código, enséñame en pocas líneas qué vas a hacer, qué archivos tocas y qué puede romperse, y espera mi visto bueno.
2. Con el visto bueno, hazla entera sin pararte en cada paso. Si algo del plan se puede hacer mejor, propónmelo; no lo cambies por tu cuenta.
3. Amplía lo que hay antes de crear algo nuevo: gran parte ya existe.
4. En lo visual, abre el juego, haz capturas a 1280×720, 740×360 y 360×740, míralas y corrige lo que veas mal antes de enseñármelo.
5. Lo que se juega con amigos lo pruebas con dos navegadores a la vez y el emulador de Firebase, nunca con la base de datos real.
6. Una fase acaba cuando cumple su «Hecho cuando» y `npm run comprobar` no da ningún fallo. Entonces guarda los cambios en la rama, escribe el relevo y dime qué has hecho, qué has comprobado, qué NO has podido probar y cómo lo pruebo yo en dos minutos.

LO QUE DECIDO YO
Pregúntame antes de: publicar o subir a main, desplegar reglas o cualquier cosa en Firebase, gastar dinero, borrar partidas o contenido, cambiar la firma del APK o meter el nombre o la cara de una persona real.

SIEMPRE EN PIE
El mismo código sirve al ordenador, al navegador del móvil, al iPhone y al APK de Android, y las partidas guardadas de ahora tienen que seguir abriéndose. Recursos solo con licencia libre y apuntados en CREDITOS.md; nada sacado de los GTA.

Háblame en español, claro y al grano. Si no sabes algo, dilo.

Empieza: lee esos documentos, ejecuta `npm ci` y `npm run comprobar -- --rapido`, y cuéntame en qué estado está el juego de verdad y tu propuesta para la fase 1.
```

**Para cada fase nueva**, conversación nueva y esto:

```text
Lee AGENTS.md, docs/plan-1.0.md y el último relevo de docs/relevos/. Comprueba con git que el relevo es cierto. Sigue con la siguiente fase sin terminar: propuesta corta primero, y espera mi visto bueno.
```

## B. En gemini.google.com (solo para pensar y revisar: no puede probar el juego)
En un ordenador: Subir → Importar código → Subir carpeta → `solo-codigo`. No subas el zip: ahí solo admite 10 archivos. Después pega:

```text
Este es el código de «Valdeiglesias Wanted», un GTA clásico de mi pueblo hecho en Three.js. Faltan a propósito los modelos, texturas y sonidos. Lee AGENTS.md, docs/plan-1.0.md y docs/next.md.

Haz de director de diseño y revísame el plan con ojo crítico: qué va a ser lo más divertido con amigos, qué sobra, qué falta y qué puede fallar en un móvil flojo o sin servidor propio. Después desarrolla la fase 3 (el pueblo compartido): las diez obras con sus cinco niveles, cuánto cuestan, qué dan, y los números para que un grupo de cuatro jugando media hora al día note avances cada día y tarde unas seis semanas en acabarlo. Enséñame la cuenta.

Cita el archivo cuando digas que algo ya existe. Si no lo encuentras, dilo. No escribas código todavía. En español.
```
