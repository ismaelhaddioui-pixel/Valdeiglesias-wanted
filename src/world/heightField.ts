import type { ElevationRaster } from './types';

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}

export class HeightField {
  readonly raster: ElevationRaster;

  constructor(raster: ElevationRaster) {
    if (!Number.isInteger(raster.nx) || !Number.isInteger(raster.nz) || raster.nx < 2 || raster.nz < 2) {
      throw new Error('El MDT debe tener al menos 2 × 2 muestras.');
    }
    if (!(raster.dx > 0) || !(raster.dz > 0) || !Number.isFinite(raster.x0) || !Number.isFinite(raster.z0)) {
      throw new Error('El MDT tiene origen o separación inválidos.');
    }
    if (raster.h.length !== raster.nx * raster.nz || raster.h.some((height) => !Number.isFinite(height))) {
      throw new Error('El MDT contiene una cantidad de alturas inválida.');
    }
    if (raster.base !== undefined && !Number.isFinite(raster.base)) {
      throw new Error('La cota base del MDT debe ser un número finito.');
    }
    this.raster = raster;
  }

  contains(x: number, z: number): boolean {
    const { x0, z0, dx, dz, nx, nz } = this.raster;
    return x >= x0 && x <= x0 + (nx - 1) * dx && z >= z0 && z <= z0 + (nz - 1) * dz;
  }

  sample(x: number, z: number): number {
    const { x0, z0, dx, dz, nx, nz, h, base = 0 } = this.raster;
    const fx = clamp((x - x0) / dx, 0, nx - 1.0001);
    const fz = clamp((z - z0) / dz, 0, nz - 1.0001);
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const height = (i: number, j: number): number => h[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)]!;
    const row = (j: number): number => catmullRom(height(ix - 1, j), height(ix, j), height(ix + 1, j), height(ix + 2, j), tx);
    return catmullRom(row(iz - 1), row(iz), row(iz + 1), row(iz + 2), tz) - base;
  }
}
