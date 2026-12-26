# Relevo · tanda G (app 0.5)

**Rama:** `valdeiglesias-next` · **Estado:** hecho, sin subir por falta de permiso de escritura.
**Hecho:** «Último en pie», noche de juegos, gestos, marcas, copiloto, retos diarios y repaso de la interfaz. Resumen técnico en `docs/next.md`.
**Probado con dos navegadores y las reglas en el emulador:** batalla en equipo y todos contra todos, noche de dos pruebas hasta el podio, golpe, airsoft, caza, pesca, carrera, derrapes (con puntos puestos a mano), copiloto y voz.
**Probado en solitario:** huracán, tormenta, tornado, alquiler diario y arranque de la fiesta. Equilibrio de la batalla simulado: jugador quieto en la calle, eliminado hacia el segundo 70 en dos partidas.
**Sin probar:** nada en un móvil de verdad, ni más de dos jugadores a la vez, ni el micrófono de la app.
**Pendiente:** permiso de escritura y que Said despliegue `nube/database.rules.json`.
**Para `main`:** el commit `22fbe16` arregla la partida de la nube, que no se sincronizaba al arrancar con la sesión abierta. Afecta a la web publicada y se puede llevar aparte.
**Ojo:** en las simulaciones no muevas al jugador en línea recta: acaba dentro de una casa y los bots no lo ven.
