# La app de Android

El juego entero (`web-next/`) dentro de una app: se abre a pantalla completa y sin descargas. Internet solo hace falta para la cuenta, los amigos y las radios.

- `app/src/main/java/…/Juego.java`: la pantalla, el botón Atrás, elegir canciones y compartir el código de sala (`VWApp.comparte`, lo único que la página puede pedir).
- `app/src/main/java/…/Archivos.java`: qué archivo se sirve y qué trozo. Se prueba sin Android con `prueba/PruebaArchivos.java`.
- La página se ve en `https://appassets.androidplatform.net`, un dominio que Google reserva para esto. Por eso **la partida de la app y la del navegador son distintas**, salvo que se entre con la misma cuenta.

**Crear el APK:** `npm run app:android` (ver `scripts/app-android.mjs`).
**Versión nueva:** sube `versionCode` y `versionName` en `app/build.gradle` y usa siempre la misma clave. Si la clave se pierde, hay que desinstalar para actualizar y se borra la partida del móvil.
**Mínimo:** Android 8 y Android System WebView al día.
