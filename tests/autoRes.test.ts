import { describe, expect, it } from 'vitest';
import { AutoRes } from '../src/render/autoRes';

const run = (a: AutoRes, ms: number, seconds: number): void => { for (let t = 0; t < seconds * 1000; t += ms) a.push(ms); };

describe('resolución automática', () => {
  it('con buen ritmo no toca nada', () => {
    const a = new AutoRes({ base: 1, max: 2, targetMs: 1000 / 60 });
    run(a, 16.7, 20); expect(a.level).toBe(1);
  });
  it('si va lento baja la resolución hasta el límite y no más', () => {
    const a = new AutoRes({ base: 1, max: 2, targetMs: 1000 / 60 });
    run(a, 40, 30); expect(a.level).toBe(2);
  });
  it('baja poco a poco y se recupera cuando vuelve el ritmo', () => {
    const a = new AutoRes({ base: 1, max: 2, targetMs: 1000 / 60 });
    run(a, 25, 2); expect(a.level).toBeGreaterThan(1); expect(a.level).toBeLessThan(1.3);
    run(a, 16.7, 120); expect(a.level).toBe(1);
  });
  it('no oscila: si al subir vuelve a ir lento, espera antes de intentarlo otra vez', () => {
    const a = new AutoRes({ base: 1, max: 2, targetMs: 1000 / 60 });
    run(a, 25, 3); const low = a.level;
    run(a, 16.7, 7);             // sube un paso
    const up = a.level; expect(up).toBeLessThan(low);
    run(a, 25, 3.2);             // y enseguida va lento: vuelve a bajar
    const after = a.level; expect(after).toBeGreaterThan(up);
    run(a, 16.7, 20);            // aunque vaya bien, se queda quieto un rato
    expect(a.level).toBeGreaterThanOrEqual(after); // no ha vuelto a subir la resolución
  });
  it('ignora un tirón suelto (mira la mediana)', () => {
    const a = new AutoRes({ base: 1, max: 2, targetMs: 1000 / 60 });
    for (let i = 0; i < 600; i++) a.push(i % 50 === 0 ? 200 : 16.7);
    expect(a.level).toBe(1);
  });
});
