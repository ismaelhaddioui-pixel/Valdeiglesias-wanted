import { describe, expect, it } from 'vitest';
import { isValidAccountName, normalizeAccountName } from '../src/platform/accountName';

describe('cuentas', () => {
  it('normaliza mayúsculas, tildes, espacios, puntos y guiones como el formato actual', () => {
    expect(normalizeAccountName('  Ána-María.2  ')).toBe('ana_maria_2');
    expect(normalizeAccountName('Peña 3')).toBe('pena_3');
  });

  it('acepta de 3 a 20 caracteres alfanuméricos o guion bajo', () => {
    expect(isValidAccountName('ana_2')).toBe(true);
    expect(isValidAccountName('ab')).toBe(false);
    expect(isValidAccountName('usuario-malo')).toBe(false);
    expect(isValidAccountName('a'.repeat(21))).toBe(false);
  });
});
