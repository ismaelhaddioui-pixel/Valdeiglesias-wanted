---
description: Crear el APK de Android
---
1. Lee `android/README.md`.
2. Comprueba que existe `android/firma.properties`. Si no, pide la clave a la persona; no crees otra.
3. Sube `versionCode` y `versionName` en `android/app/build.gradle`.
4. `npm run app:android`
5. Instálalo en un móvil (`adb install -r <apk>`) y prueba: arrancar, conducir, botón Atrás, música propia y compartir código de sala.
