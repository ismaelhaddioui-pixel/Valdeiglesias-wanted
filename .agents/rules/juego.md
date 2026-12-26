---
trigger: always_on
---
# Valdeiglesias Wanted
Manda `AGENTS.md`, en la raíz: léelo antes de nada. Esto es lo que más se rompe:

- Textos, commits y mensajes en español. Decide la persona: lo que cueste deshacer (publicar, borrar, desplegar reglas) se pregunta.
- **Lo que entra en `main` se publica.** Rama corta, Pull Request y pruebas en verde.
- No leas `game.js` entero (14.000 líneas): usa `npm run -s mapa -- quien <función>` y `ver <función>`.
- Casi todo lo nuevo va en `next/`. En `game.js`, solo ganchos protegidos con `window.__next`.
- Nada de marcas, modelos, texturas, audio ni código de otros juegos. Todo recurso, con licencia libre y apuntado en `CREDITOS.md`.
- Nada a ojo: prueba, captura y mira la captura en vertical y en horizontal. Si algo no se ha probado, se dice.
- Claves de firma, contraseñas y datos de jugadores, nunca en el repositorio.
