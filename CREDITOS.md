# Créditos de recursos externos

Todo lo que viene de fuera es gratis y de uso libre.

## Personas animadas (Quaternius, CC0)

- «Ultimate Modular Men» y «Ultimate Modular Women» de Quaternius (https://quaternius.com), licencia CC0 1.0.
  Están en `gente/`: cada personaje se juntó en una sola malla (una llamada de dibujo) y se cuantizó con glTF-Transform.
  Las animaciones (quieto, andar, correr, puñetazo, golpe, muerte) están una sola vez en `gente/animaciones.glb`.
- `lib/GLTFLoader.js` y `lib/SkeletonUtils.js`: Three.js r128 (licencia MIT), los mismos que la versión de `lib/three.min.js`.

## Coches (Kenney, CC0)

- «Car Kit» de Kenney (https://kenney.nl/assets/car-kit), licencia CC0 1.0. Están en `coches/`.
  Cada modelo se pasó a una sola malla con el color en los vértices (como los coches que ya tenía el juego)
  y se marcó la chapa para pintarla del color de cada coche.

## Edificios reales

- Plantas y número de plantas: Dirección General del Catastro (INSPIRE, municipio 28133), en `data.json` → `cat`.
  Reutilización libre citando la fuente.

## Texturas de foto (Poly Haven, CC0)

- https://polyhaven.com, licencia CC0 1.0. Están en `tex/` (WebP, 1024 px): adoquín, revoco, granito, ladrillo,
  teja, asfalto, acera, tierra y hierba. Se dibujan dentro de las texturas que ya tenía el juego.

## Iconos (Lucide, ISC)

- https://lucide.dev, licencia ISC (libre, también para uso comercial). Solo los iconos que usa el juego, en `lib/iconos.js`.

## Árboles (EZ-Tree, MIT)

- Generados con EZ-Tree de Daniel Greenheck (https://github.com/dgreenheck/ez-tree, licencia MIT), presets
  roble, fresno y pino, aligerados. Cortezas de Poly Haven y TextureCan (CC0). Están en `arboles/`.

## Posición de los árboles (PNOA, IGN)

- Detectados en la ortofoto PNOA máxima actualidad, © Instituto Geográfico Nacional (scne.es), licencia CC-BY 4.0.
  Se guardan en `data.json` (`trees`: x, z y radio de copa en decímetros).

## Color de las fachadas (Catastro)

- Sacado de las fotos de fachada de la Sede Electrónica del Catastro (servicio público gratuito): solo se guarda
  un color por edificio en `data.json` (`catCol`), no las fotos.
