# Relevo · tandas D, E y F (app 0.4)

**Hecho:** todo lo apuntado en las tandas D, E y F de `docs/cola-ideas.md`. Resumen técnico en `docs/next.md`.
**Probado en Chromium:** los seis juegos en solitario (golpe completo hasta cobrar), la grúa hasta nueve plantas, incendio y vecinos, lanzadera con récord, cohete, ultraligero y jet, mapa en vertical y tumbado, voz entre dos participantes simulados con micrófono falso, copiloto con un coche simulado. Reglas del online: 9 de 9 en el emulador de base de datos.
**Sin probar:** nada en un Honor o Pixel de verdad; voz y juegos con dos móviles reales; permiso de micrófono de la app; huracán, tormenta y fiesta con DJ vistos en pantalla.
**Pendiente:** permiso de escritura para subir la rama y abrir el PR; que Said despliegue las reglas.
**Ojo:** `firebase-tools` 16 pide Java 25; con Java 21 el emulador se arranca a mano: `java -jar ~/.cache/firebase/emulators/firebase-database-emulator-v4.11.2.jar --host 127.0.0.1 --port 9000` y `FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 npx vitest run tests/online.rules.test.ts`.
**Siguiente:** prueba en móvil de verdad y ajustar puntería y dificultad del airsoft con lo que salga.
