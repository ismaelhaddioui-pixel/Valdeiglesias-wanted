# 2026-12-26 · Ultra, física de ordenador y encargo de Unreal

**Quién:** el hermano de Ismael + Claude · **Rama/PR:** `valdeiglesias-next`, PR #53 · **Estado:** 0.8 hecha; Unreal sin empezar

## Qué se quería
Que las manos al apuntar dejaran de ser bolas, un salto grande de gráficos y física en ordenador, y un encargo para que Gemini haga una versión en Unreal.

## Qué está hecho y comprobado
- Manos y armas: capturas en primera y tercera persona, en Mínima táctil y en Ultra.
- Ultra: capturas de día, atardecer, noche mojada y en coche. En táctil no se ofrece.
- Física: farola, silla y banco salen volando al embestirlos, dejan el hueco y vuelven a su sitio. Coche volcado y piezas sueltas en una explosión. En táctil no se descarga Jolt.
- `unreal/mundo.py` y `unreal/blender/pueblo.py`: ejecutados con Blender 5.3 sin gráfica (297 casas en un trozo de 240 m).

## Qué falta, en orden
1. Medir Ultra en un ordenador con tarjeta gráfica: aquí se dibuja sin ella y solo se sabe que cuesta entre 1,3 y 1,6 veces más que Alta.
2. Probar la 0.8 en el Honor, el Pixel y un iPhone de verdad.
3. Unreal, fase 0, cuando haya ordenador (`docs/gemini-unreal.md`).

## Decisiones de la persona
- Unreal es una versión aparte. La de navegador y móvil sigue siendo la principal.

## Cuidado con
- `joltLoad50()` crea otro mundo cada vez que se llama.
- La importación en Unreal no se ha probado.
- Los contenedores de basura siguen fijos.
