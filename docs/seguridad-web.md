# Seguridad de la web y de las descargas

Nada es invulnerable. Esto es lo que está puesto, lo que falta y a quién le toca.

## Puesto en el repositorio
- **`presenta/`**: política de contenido estricta (`default-src 'none'`). Solo carga archivos propios, sin código en línea, sin formularios, sin cookies y sin nada de otras webs.
- **Descargas**: en las versiones de GitHub, con su huella SHA-256 escrita en la página. El APK va firmado siempre con la misma clave, que no está en el repositorio.
- **App de Android**: solo pide internet y micrófono, y el micrófono al activar la voz.
- **Textos de otros jugadores** (nombres, mensajes de sala): en `next/` se escriben como texto, nunca como HTML.
- **Partidas en línea**: `nube/database.rules.json` cierra todo por defecto; cada uno escribe solo lo suyo, con tope de tamaño y de frecuencia.
- `SECURITY.md`, para que avisen de fallos en privado.

## Falta, y solo lo puede hacer quien tiene la cuenta
1. **Cabeceras del dominio.** `valdeiglesias.saiid.es` responde desde Vercel, pero los archivos los sirve GitHub Pages por detrás. Un `vercel.json` en este repositorio no haría nada: va en el proyecto de Vercel que tiene el dominio. Añadir a su `vercel.json`:

```json
{
  "headers": [{
    "source": "/(.*)",
    "headers": [
      { "key": "Strict-Transport-Security", "value": "max-age=31536000" },
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
      { "key": "Content-Security-Policy", "value": "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "microphone=(self), camera=(), geolocation=(), payment=(), usb=()" }
    ]
  }]
}
```

   Se comprueba con `curl -sI https://valdeiglesias.saiid.es/`.
2. **Reglas de Firebase.** Desplegar `nube/database.rules.json`. Hasta entonces mandan las que haya puestas.
3. **Clave de Firebase.** Es pública a propósito, pero conviene limitarla por dominio en Google Cloud y activar App Check.
4. **GitHub.** Verificación en dos pasos en todas las cuentas, rama `main` protegida (con PR y pruebas en verde) y aviso privado de fallos activado.

## Riesgos conocidos
- `.github/workflows/historia.yml` junta solo los cambios de `historia/` de las cuentas de su lista: si entran en una de esas cuentas, publican sin revisión.
- El juego usa código en línea, así que su política de contenido no puede ser tan estricta como la de `presenta/`.
- Las dependencias que se publican no tienen avisos (`npm audit --omit=dev`). Las de desarrollo tienen 7 de gravedad media (`glob`, `minimatch`): no llegan al jugador.
- Es un juego sin servidor propio: un tramposo puede falsear su propia posición o sus puntos en una sala.
