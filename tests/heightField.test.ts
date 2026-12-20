import { describe, expect, it } from 'vitest';
import { HeightField } from '../src/world/heightField';
import type { ElevationRaster } from '../src/world/types';

const linearRaster: ElevationRaster = {
  x0: 10,
  z0: -2,
  dx: 2,
  dz: 3,
  nx: 4,
  nz: 3,
  base: 100,
  h: Array.from({ length: 12 }, (_, index) => {
    const row = Math.floor(index / 4);
    const column = index % 4;
    return 100 + 2 * column + 3 * row;
  }),
};

describe('HeightField', () => {
  it('interpola una superficie lineal y aplica la cota base', () => {
    expect(new HeightField(linearRaster).sample(13, 1)).toBeCloseTo(6);
  });

  it('sujeta las muestras fuera del raster al borde y devuelve valores finitos', () => {
    const field = new HeightField(linearRaster);
    expect(field.sample(-500, -500)).toBeCloseTo(field.sample(10, -2));
    expect(field.sample(500, 500)).toBeCloseTo(field.sample(16, 4));
  });

  it('rechaza grids incompletos y cotas no finitas', () => {
    expect(() => new HeightField({ ...linearRaster, h: [1, 2] })).toThrow(/cantidad de alturas/);
    expect(() => new HeightField({ ...linearRaster, base: Number.NaN })).toThrow(/cota base/);
  });
});
