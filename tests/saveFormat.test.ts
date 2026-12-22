import { describe, expect, it } from 'vitest';
import { readGameSave, writeGameSave } from '../src/platform/saveFormat';

describe('formato de partida', () => {
  it('lee una partida antigua que todavía no contiene posición', () => {
    const save = readGameSave('{"money":120,"done":{"inicio":true}}');
    expect(save).toMatchObject({ money: 120, done: { inicio: true } });
    expect(save?.pos).toBeUndefined();
  });

  it('conserva los datos existentes y escribe posición y marca de tiempo', () => {
    const raw = writeGameSave({ money: 50, inventory: { rasca: 2 } }, { x: 8, z: -4, yaw: 1.2 }, 1234);
    expect(readGameSave(raw)).toMatchObject({ money: 50, inventory: { rasca: 2 }, pos: { x: 8, z: -4, yaw: 1.2 }, ts: 1234 });
  });

  it('tolera JSON corrupto y elimina posiciones no finitas', () => {
    expect(readGameSave('{')).toBeNull();
    expect(readGameSave('[]')).toBeNull();
    expect(readGameSave('{"money":4,"pos":{"x":null,"z":0,"yaw":0}}')).toEqual({ money: 4 });
  });

  it('no serializa una posición inválida', () => {
    expect(() => writeGameSave({}, { x: Number.NaN, z: 0, yaw: 0 })).toThrow(/posición o fecha inválida/);
  });
});
