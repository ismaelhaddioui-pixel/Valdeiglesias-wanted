# Valdeiglesias Next

El mismo juego con más imagen, física, vecinos y pueblo real. Se abre en `/next.html`; `game.js` e `index.html` no cambian.
Misiones, partida guardada y controles son los de siempre. **O** abre los ajustes y **T** compara con el juego normal.

## Cómo está montado
`next.html` carga `index.html` y añade `next/main.js`, que se engancha a `renderer.render`. Si algo falla, se apaga solo y sigue el juego normal.

| Archivo | Qué hace |
|---|---|
| `imagen.js` | Luz HDR, reflejos en mojado, sombras de contacto, bruma, rayos de sol, desenfoque, color |
| `luces.js` | Farolas, faros, frenos y sirenas que alumbran |
| `coches.js`, `cuerpos.js`, `fisica.js` | Suspensión, inercia, abolladuras y caídas con peso |
| `gente.js` | Cambia el cuerpo de cada persona por el avatar que más se le parece |
| `pueblo.js` | Proyecta la ortofoto oficial en suelos, parques y tejados |
| `panel.js` | Ajustes, niveles de calidad y comparación |

Para rehacer los recursos: `scripts/next-gente.mjs`, `npm run modelos -- next/gente/*.glb` y `scripts/next-texturas.py`.

## De dónde salen las ideas (GTA IV en PC)
- Path tracing con RTX Remix: calles mojadas y luces dinámicas. <https://www.dsogaming.com/mods/grand-theft-auto-4-path-tracing-rtx-remix-mod-released/>
- FusionFix (GPL-3.0: solo ideas, nada de código): sombras de contacto, rayos de sol, bruma, autoexposición. <https://github.com/ThirteenAG/GTAIV.EFLC.FusionFix>
- Euphoria: cuerpos con peso. <https://gta.wiki/w/Euphoria>
- Coches con suspensión e inercia. <https://traxion.gg/how-grand-theft-auto-iv-broke-the-open-world-mould-for-vehicle-physics/>

## Fidelidad con San Martín: qué se ha medido
- **Calles y edificios:** al dibujar los 5979 edificios del Catastro y las calles sobre la ortofoto, coinciden a simple vista en la zona revisada (centro, unos 280 × 240 m).
- **Relieve:** el del juego (25 m) frente al oficial de 5 m, en 1,6 × 1,6 km: 1,22 m de error medio (RMS), 2,46 m en el 95 % y 8,1 m el peor. En las calles, 1,00 m. El de 5 m viene en metros enteros, así que parte es redondeo.
- **Iglesia:** la real tiene tejado de pizarra (corregido el color) y su eje largo va de norte a sur, unos 30 × 40 m; en el juego va de este a oeste.
- **Castillo:** el real es casi cuadrado, unos 30 × 30 m, con torres redondas al NO, SO y SE y la torre cuadrada al NE; en el juego mide 40 × 30 m, tiene cuatro redondas y la cuadrada va dentro.

## Límites conocidos
- La forma de la iglesia y del castillo está en `game.js`, con sus choques y la misión del campanario. Cambiarla es otra tarea y hacen falta fotos de los alzados.
- La ortofoto trae coches y sombras pintados en el suelo; de cerca (0,4 m por píxel) se ve borrosa.
- Las fachadas siguen siendo planas y de unos pocos tipos: no son la fachada real de cada casa.
- El protagonista nuevo no enseña la ropa ni el corte de pelo comprados; se puede apagar en los ajustes.
- La velocidad en una tarjeta gráfica real está sin medir: se ha hecho en un servidor sin tarjeta. Referencia, misma vista del castillo en calidad alta: 840 llamadas de dibujo y 3,4 millones de triángulos por fotograma, frente a 718 y 2,3 del juego normal. Los vecinos nuevos y el pueblo cuestan unos 0,25 ms de procesador por fotograma.
