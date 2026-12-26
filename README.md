# Valdeiglesias Wanted

Juego 3D estilo GTA ambientado en San Martín de Valdeiglesias (Madrid). Se juega en el navegador, en móvil y ordenador.

**Jugar:** https://valdeiglesias.saiid.es

## Probarlo en tu ordenador

Hace falta [Node](https://nodejs.org) 24 o más nuevo.

```
npm ci
npm run dev
```

Se abre en http://127.0.0.1:5173/Valdeiglesias-wanted/

Antes de subir cambios: `npm run test:humo` arranca el juego y recorre los interiores y las misiones.

## Qué hay en cada sitio

| Sitio | Qué es |
| --- | --- |
| `index.html`, `tema.css`, `game.js`, `data.json` | El juego: página, estilos, código y mapa del pueblo |
| `historia/` | Frases de los personajes y misiones, en archivos de texto. Guía: [historia/LEEME.md](historia/LEEME.md) |
| `gente/`, `coches/`, `arboles/`, `tex/` | Modelos 3D y texturas |
| `music/`, `sfx/`, `voz/` | Música, efectos y voces |
| `fuentes/`, `icons/`, `assets/`, `og.jpg` | Letras, iconos e imágenes |
| `lib/` | Librerías guardadas en el repo (Three.js, js-yaml, iconos) |
| `sw.js`, `manifest.webmanifest` | Para instalar el juego como app |
| `errores.js`, `errores.html` | Recogida de errores de los jugadores |
| `nube/` | Reglas y configuración de Firebase |
| `scripts/`, `tests/`, `.github/` | Pruebas y herramientas |
| `docs/` | Guía completa, auditoría, decisiones y relevos entre personas e IA |
| `motor.html`, `src/` | Motor nuevo de pruebas (Babylon.js), aparte del juego |

Más detalle para programar: [AGENTS.md](AGENTS.md) (lo básico) y [docs/GUIA.md](docs/GUIA.md) (todo). Recursos de fuera y licencias: [CREDITOS.md](CREDITOS.md).
