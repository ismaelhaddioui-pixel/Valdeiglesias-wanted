export interface ElevationRaster {
  x0: number;
  z0: number;
  dx: number;
  dz: number;
  nx: number;
  nz: number;
  h: number[];
  base?: number;
  source?: string;
}

export type RoadType =
  | 'trunk'
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'unclassified'
  | 'residential'
  | 'living_street'
  | 'pedestrian'
  | 'service'
  | string;

export type RoadRecord = [type: RoadType, name: string, points: number[]];

export interface WorldData {
  roads: RoadRecord[];
  elev: ElevationRaster;
  buildings: number[][];
  blv?: number[];
}

/** Datos completos de data.json que usa el motor nuevo. */
export interface WorldDataV2 extends WorldData {
  /** Edificios del Catastro: [plantas, x1, z1, x2, z2, …] en decímetros. */
  cat?: number[][];
  catSrc?: string;
}
