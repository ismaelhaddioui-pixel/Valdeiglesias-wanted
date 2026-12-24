# 2026-12-24 · Auditoría y orden del repo

**Quién:** el hermano de Ismael + Claude · **Rama:** `auditoria-y-relevos` · **Estado:** hecho, pendiente de que lo reviséis

## Qué se quería
Auditar antes de tocar, ordenar el repo para trabajar con varias IA y proponer un motor de nueva generación sin romper la esencia.

## Qué está hecho y comprobado
- Auditoría: `docs/auditoria/2026-12-24.md`; proyectos de GTA: `docs/auditoria/referencias-gta.md`.
- `npm run -s mapa`: consulta `game.js` sin leerlo (`tests/mapa.test.ts`).
- `AGENTS.md` corto; el `CLAUDE.md` de siempre está entero en `docs/GUIA.md`.
- `game.js`, `index.html` y todo lo demás del juego: sin tocar (`git diff --stat origin/main`).

## Qué falta, en orden
1. Que Ismael y Said digan si les vale lo de `AGENTS.md` (cambia lo que leen sus Claude).
2. Fase 1 de la auditoría: portada en WebP, avisos que se pisan y «GTA» en la portada.
3. Decidir el motor: `docs/decisiones/0001-motor.md`.

## Cuidado con
- Si alguien tiene una rama que cambia `CLAUDE.md`, dará conflicto: su cambio va ahora en `docs/GUIA.md`.
- Node: `package.json` pide 24.12 o más; esto se probó con 22.24.
