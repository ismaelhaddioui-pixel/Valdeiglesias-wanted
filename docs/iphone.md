# Valdeiglesias Next en el iPhone

No hay archivo que instalar, como el APK de Android: Apple solo lo permite con una cuenta de desarrollador y un Mac. Se instala desde Safari.

## Colgarlo
1. `node scripts/next-navegador.mjs --paquete` deja en `web-next/` la carpeta lista.
2. Súbela entera a un alojamiento con HTTPS. Sin HTTPS no se puede instalar ni abre sin conexión.
3. No la pongas en `valdeiglesias.saiid.es`: ahí está el juego publicado.

## Instalarlo (lo que hay que decirle a quien lo pruebe)
1. Abre el enlace en **Safari**, no dentro de WhatsApp o Instagram.
2. Botón **Compartir** → **Añadir a pantalla de inicio** → **Añadir**.
3. Ábrelo desde el icono nuevo y juega con el móvil tumbado.

## Qué lleva
- `next/app/manifest.webmanifest` y `next/app/sw.js`: nombre, icono, arranque sin conexión y copia de lo que no cambia. La versión de la copia sale de la huella de los archivos.
- El sonido no depende del interruptor de silencio (iOS 16.4 o posterior).
- Calidad de inicio «Baja»: Safari no dice qué modelo es y cierra la página si gasta demasiada memoria. Se sube en los ajustes.

## Probado
- En WebKitGTK, que comparte motor con Safari, a 844 × 390 y con los mandos táctiles: arranca, calle, traje de alas, bola y monopatín, sin errores.
- **Sin probar:** un iPhone de verdad. Allí falta ver la memoria, los fotogramas, el sonido y el teclado.
