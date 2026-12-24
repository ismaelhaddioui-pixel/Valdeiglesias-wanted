import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const mapa = (...args: string[]) => spawnSync(process.execPath, ['scripts/mapa.mjs', ...args], { encoding: 'utf8' });

// Si game.js cambia de forma y el mapa deja de entenderlo, mejor que avise aquí que engañar a quien lo consulta.
describe('mapa de game.js', () => {
  it('encuentra una función, quién la amplía y quién la usa', () => {
    const r = mapa('quien', 'openDlg');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^openDlg \(función\) · game\.js:\d+/);
    expect(r.stdout).toMatch(/game\.js:\d+ · bloque 11 · en hookVoices/);
    expect(r.stdout).toMatch(/La usan \(\d+\): .*findInteract/);
  });
  it('lista los bloques y da un número libre mayor que todos', () => {
    const nums = [...mapa('bloques').stdout.matchAll(/^\s*(\d+)\s/gm)].map((m) => Number(m[1]));
    const libre = Number(/Siguiente bloque: (\d+)/.exec(mapa('libre').stdout)?.[1]);
    expect(nums.length).toBeGreaterThan(30);
    expect(libre).toBe(Math.max(...nums) + 1);
  });
  it('falla y sugiere nombres si no existe', () => {
    const r = mapa('quien', 'opendl');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('openDlg');
  });
}, 30_000);
