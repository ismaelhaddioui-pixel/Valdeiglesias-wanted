# 2026-12-25 · Casas, amigos, tres deportivos y app de Android (para Antigravity)

**Quién:** el hermano de Ismael + Claude · **Rama/PR:** `valdeiglesias-next` (sin subir: GitHub da 403) · **Estado:** hecho; falta probarlo en móviles y activar el online

## Qué se quería
App descargable; conectarse con amigos para carreras y quedadas desde un móvil dentro del juego; coches guapos y personalizados
(tipo Subaru y Golf); subir de nivel para comprar casa y terreno y mejorarlos como en los Sims, con piscina, plantación y música.

## Qué está hecho y comprobado
Todo en un contenedor sin gráfica real y sin emulador de Android.
- **Coches:** Pléyade STR, Pádel GTR y Horizonte R4. Comprados en el concesionario, abierta la puerta, conducidos y tuneados, con fotos.
- **Casas:** 4 terrenos, 4 casas y 44 cosas. Comprado, colocado y usado en el navegador; se guarda al recargar.
- **Amigos:** dos navegadores contra los emuladores de Firebase: sala, mensajes, quedada, coche tuneado visto por el otro, carrera entera y
  tabla. Salida con 0,12 y 0,15 s de diferencia. Reglas: `tests/online.rules.test.ts`, 7 pruebas.
- **Carreras:** los seis circuitos salen; los nuevos no se han conducido enteros a mano.
- **App:** APK firmado, con los mismos archivos que `web-next/`. El contenido del APK arranca en Chromium con el dominio de la app, sin errores.
  **No se ha instalado en ningún teléfono.**
- Mínima: chalet con 27 cosas, 108 órdenes y 163 mil triángulos desde fuera; 80 y 192 dentro. Sin finca a la vista: pueblo 204 órdenes y 253 mil triángulos; en coche 201 y 229; monte 127 y 136.

## Qué falta, en orden
1. Instalar el APK en el Honor y en el Pixel: arrancar, conducir, botón Atrás, música propia, compartir código. Apuntar los FPS.
2. Que Said despliegue las reglas: `cd nube && npx firebase-tools deploy --only database`. **Sin esto las salas no funcionan.**
3. Subir la rama y abrir el PR cuando Ismael dé permiso de escritura. Lo que entra en `main` cambia la web pública: el PR va en borrador.
4. Enseñar a los amigos sentados dentro del coche también en el móvil.
5. Voz o emotes en las quedadas, y visitar la casa de un amigo (hoy cada uno ve solo la suya).

## Decisiones de la persona
- Coches parecidos a los reales, sin marcas. Tres modelos vienen de Sketchfab (CC BY 4.0, en `CREDITOS.md`), sin insignias.
- El trabajo sigue en Google Antigravity: reglas, habilidades y flujos en `.agents/`.

## Cuidado con
- La clave que firma la app **no está en el repositorio**. La tiene el hermano de Ismael. Si se pierde, no se puede actualizar la app sin desinstalar.
- La partida de la app y la del navegador son distintas si no se entra con la misma cuenta.
- El plan gratis de Firebase da para unas 50 personas en sala a la vez.
- Para probar salas sin tocar los datos reales: emuladores, y bloquear `googleapis.com` y `firebasedatabase.app` en la prueba.
